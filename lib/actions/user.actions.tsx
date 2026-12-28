"use server";

import { ID, Query } from "node-appwrite";
import { createAdminClient, createAuthClient, createSessionClient } from "./appwrite";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";

import {
  encryptId,
  extractCustomerIdFromUrl,
  parseStringify,
  usPostalCodeSchema,
} from "../utils";
import { revalidatePath } from "next/cache";
import { plaidClient } from "@/lib/plaid";
import {
  ProcessorTokenCreateRequestProcessorEnum,
  type CountryCode,
  type Products,
  type ProcessorTokenCreateRequest,
} from "plaid/legacy";
import { addFundingSource, createDwollaCustomer } from "./dwolla.actions";


async function setSessionCookie(secret: string, expire: string) {
  (await cookies()).set("appwrite-session", secret, {
    path: "/",
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expire),
  });
}

// Getting the userId 

export const getUserInfo = async ({ userId }: getUserInfoProps) => {

try{
  const  {database} = await createAdminClient();
  const user = await database.listDocuments(
    USER_COLLECTION_ID!,
    DATABASE_ID!,
    [Query.equal("userId", [userId])]
  );
  return parseStringify(user.documents[0]);
  }catch(error){
    console.log(error);
  }

}

// Signin export 

export const Signin = async ({ email, password }: LoginUser) => {
  let stage = "creating the Appwrite session";

  try {
    const { account } = await createAuthClient();
    const session = await account.createEmailPasswordSession({
      email,
      password,
    });

    if (!session.secret) {
      throw new Error(
        "Appwrite did not return a session secret. Check that the API key has the sessions.write scope."
      );
    }

    stage = "saving the session cookie";
    await setSessionCookie(session.secret, session.expire);

    const user = await getUserInfo({ userId: session.userId });

    return {
      success: true,
      message: "Signed in successfully.",
      user,
    };
  } catch (error) {
    console.error(
      `SIGN-IN ERROR while ${stage}:`,
      error instanceof Error ? error.message : "Unknown Appwrite error."
    );

    return {
      success: false,
      message:
        process.env.NODE_ENV === "development" && error instanceof Error
          ? `Sign-in failed while ${stage}: ${error.message}`
          : "Unable to sign in. Check your email and password, then try again.",
    };
  }
};

// Signup export

export const Signup = async ({password, ...userData}: SignUpParams) => {
  const { email,firstName, lastName } = userData;

  let newUserAccount;

  try {
    const postalCodeResult = usPostalCodeSchema.safeParse(userData.postalCode);
    if (!postalCodeResult.success) {
      return {
        success: false,
        message:
          postalCodeResult.error.issues[0]?.message ??
          "Enter a valid U.S. ZIP code.",
      };
    }

    const postalCode = postalCodeResult.data;
    const { user, database } = await createAdminClient();
    newUserAccount = await user.create(
      ID.unique(),
      email,
      undefined,
      password,
      `${firstName} ${lastName}`
    );
    
    if(!newUserAccount)throw new Error("Error creating user")

    const dwollaCustomerUrl = await createDwollaCustomer({
      ...userData,
      postalCode,
      dateOfBirth: userData.dob,
      type: "personal",
    });

    if(!dwollaCustomerUrl) throw new Error("Error creating Dwolla customer");
    const dwollaCustomerId = extractCustomerIdFromUrl(dwollaCustomerUrl);

    const newUser =  await database.createDocument(
      DATABASE_ID!,
      USER_COLLECTION_ID!,
      ID.unique(),
      {
        ...userData,
        userId: newUserAccount.$id,
        dwollaCustomerId,
        dwollaCustomerUrl,
        sharaebleId: ID.unique(),
      }
    );
    const { account } = await createAuthClient();
    const session = await account.createEmailPasswordSession({
      email,
      password,
    });

    if (!session.secret) {
      throw new Error(
        "Appwrite did not return a session secret. Check that the API key has the sessions.write scope."
      );
    }

    await setSessionCookie(session.secret, session.expire);

    return {
      success: true,
      message: "Account created successfully!",
      user: parseStringify({
        $id: newUserAccount.$id,
        name: newUserAccount.name,
        dwollaCustomerId,
      }),
    };
  } catch (error) {
    console.error("SIGNUP ERROR:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Signup failed. Please try again.",
    };
  }
}
// getLoggedInUser export

export async function getLoggedInUser() {
  try {
    const sessionSecret = (await cookies()).get("appwrite-session")?.value;
    if (!sessionSecret) return null;

    const { account } = await createSessionClient(sessionSecret);
    const { database } = await createAdminClient();
    const result = await account.get();

    //const user = await getUserInfo({ userId: result.$id });

    // Query your database user collection using the user's ID
    const user = await database.listDocuments(
      DATABASE_ID!,
      USER_COLLECTION_ID!,
      [Query.equal("userId", [result.$id])]
    );

    if (user.documents.length === 0) return null;

    // Return the database document which contains your firstName, lastName, etc.
    return parseStringify(user.documents[0]);
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET LOGGED-IN USER ERROR:", error);
    return null;
  }
}

// logoutAccount export

export const logoutAccount = async () => {
  const cookieStore = await cookies();
  const sessionSecret = cookieStore.get("appwrite-session")?.value;

  if (sessionSecret) {
    try {
      const { account } = await createSessionClient(sessionSecret);
      await account.deleteSession("current");
    } catch (error) {
      console.error(
        "APPWRITE SESSION REVOCATION ERROR:",
        error instanceof Error ? error.message : "Unknown Appwrite error."
      );
    }
  }

  cookieStore.delete("appwrite-session");
  return true;
}



// EXCHANGE PLAID PUBLIC TOKEN
// This function exchanges a public token for an access token and item ID
export const exchangePublicToken = async ({
  publicToken,
  user,
}: exchangePublicTokenProps) => {
  try {
    // Exchange public token for access token and item ID
    const response = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken,
    });

    const accessToken = response.data.access_token;
    const itemId = response.data.item_id;

    // Get account information from Plaid using the access token
    const accountsResponse = await plaidClient.accountsGet({
      access_token: accessToken,
    });

    const accountData = accountsResponse.data.accounts[0];

    // Create a processor token for Dwolla using the access token and account ID
    const request: ProcessorTokenCreateRequest = {
      access_token: accessToken,
      account_id: accountData.account_id,
      processor: ProcessorTokenCreateRequestProcessorEnum.Dwolla,
    };

    const processorTokenResponse =
      await plaidClient.processorTokenCreate(request);
    const processorToken = processorTokenResponse.data.processor_token;

    // Create a funding source URL for the account using the Dwolla customer ID, processor token, and bank name
    const fundingSourceUrl = await addFundingSource({
      dwollaCustomerId: user.dwollaCustomerId,
      processorToken,
      bankName: accountData.name,
    });

    // If the funding source URL is not created, throw an error
    if (!fundingSourceUrl) throw Error;

    // Create a bank account using the user ID, item ID, account ID, access token, funding source URL, and sharable ID
    await createBankAccount({
      userId: user.$id,
      bankId: itemId,
      accountId: accountData.account_id,
      accessToken,
      fundingSourceUrl,
      sharableId: encryptId(accountData.account_id),
    });

    // Revalidate the path to reflect the changes
    revalidatePath("/");

    // Return a success message
    return parseStringify({
      publicTokenExchange: "complete",
    });
  } catch (error) {
    // Log any errors that occur during the process
    console.error("An error occurred while creating exchanging token:", error);
  }
};

const {
  APPWRITE_DATABASE_ID: DATABASE_ID,
  APPWRITE_USER_COLLECTION_ID:USER_COLLECTION_ID,
  APPWRITE_BANK_COLLECTION_ID:BANK_COLLECTION_ID,
} = process.env;

// createLinkToken export

export const createLinkToken = async (user: PlaidUser) => {
  try {
    const tokenParams = {
      user: {
        client_user_id: user.$id
      },
      client_name: "Horizon",
      products: ['auth', 'transactions'] as Products[],
      country_codes: ['US'] as CountryCode[],
      language: "en",
    };
    const response = await plaidClient.linkTokenCreate(tokenParams);
    return parseStringify({ linkToken: response.data.link_token });
  } catch (error) {
    console.error('An error occurred while creating link token:', error);
  };
}

export const createTransactionsConsentLinkToken = async ({
  bankDocumentId,
}: {
  bankDocumentId: string;
}) => {
  const loggedIn = await getLoggedInUser();
  if (!loggedIn?.userId) {
    throw new Error("Sign in before updating bank permissions.");
  }

  const bank = await getBank({ documentId: bankDocumentId });
  if (!bank?.accessToken || bank.userId !== loggedIn.userId) {
    throw new Error("The selected bank connection was not found.");
  }

  try {
    const response = await plaidClient.linkTokenCreate({
      user: {
        client_user_id: loggedIn.userId,
      },
      client_name: "Horizon",
      country_codes: ["US"] as CountryCode[],
      language: "en",
      access_token: bank.accessToken,
      additional_consented_products: ["transactions"] as Products[],
    });

    return parseStringify({ linkToken: response.data.link_token });
  } catch (error) {
    console.error(
      "CREATE TRANSACTIONS CONSENT LINK ERROR:",
      error instanceof Error ? error.message : "Unknown Plaid error."
    );
    throw error;
  }
};

//  createBankAccount export

export const createBankAccount = async ({
  
userId,
bankId,
accountId,
accessToken,
fundingSourceUrl,
sharableId,
}:createBankAccountProps) => {
try {
 const {database} = await createAdminClient();
 const bankAccount = await database.createDocument(
  DATABASE_ID!,
  BANK_COLLECTION_ID!,
  ID.unique(),
    {
      userId,
      bankId,
      accountid: accountId,
      accessToken,
      fundingSourceUrl,
      sharaebleId: sharableId,
    }
 )
 return parseStringify(bankAccount);
}catch (error) {
 console.error('An error occurred while creating bank account:', error);
 throw error;
}

}

// getBanks export

export const getBanks = async ({ userId }: getBanksProps): Promise<Bank[]> => {
  try{
  const  {database} = await createAdminClient();
  const banks = await database.listDocuments(
    DATABASE_ID!,
    BANK_COLLECTION_ID!,
    [Query.equal("userId", [userId])]
  );
  return parseStringify(banks.documents);
  }catch(error){
    console.error("GET BANKS ERROR:", error);
    throw error;
  }
}

// getBank export

export const getBank = async ({ documentId }: getBankProps) => {
  try {
    const { database } = await createAdminClient();
    const bank = await database.getDocument(
      DATABASE_ID!,
      BANK_COLLECTION_ID!,
      documentId
    );

    return parseStringify(bank);
  } catch (error) {
    console.error("GET BANK ERROR:", error);
    return null;
  }
};
export const getBankByAccountId = async ({ accountId }: getBankByAccountIdProps) => {
  try {
    const { database } = await createAdminClient();
    const banks = await database.listDocuments(
      DATABASE_ID!,
      BANK_COLLECTION_ID!,
      [Query.equal("accountid", [accountId])]
    );

    if (banks.documents.length !== 1) {
      return null;
    }
    return parseStringify(banks.documents[0]);
  } catch (error) {
    console.error("GET BANK ERROR:", error);
    return null;
  }
};