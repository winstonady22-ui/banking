"use server";

import { Client } from "dwolla-v2";
import { Query } from "node-appwrite";
import { createAdminClient, createSessionClient } from "./appwrite";

const DATABASE_ID = process.env.APPWRITE_DATABASE_ID;
const BANK_COLLECTION_ID = process.env.APPWRITE_BANK_COLLECTION_ID;

class TransferValidationError extends Error {}

const getEnvironment = (): "production" | "sandbox" => {
  const environment = process.env.DWOLLA_ENV as string;

  switch (environment) {
    case "sandbox":
      return "sandbox";
    case "production":
      return "production";
    default:
      throw new Error(
        "Dwolla environment should either be set to `sandbox` or `production`"
      );
  }
};

const dwollaClient = new Client({
  environment: getEnvironment(),
  key: process.env.DWOLLA_KEY as string,
  secret: process.env.DWOLLA_SECRET as string,
});

// Create a Dwolla Funding Source using a Plaid Processor Token
export const createFundingSource = async (
  options: CreateFundingSourceOptions
) => {
  try {
    return await dwollaClient
      .post(`customers/${options.customerId}/funding-sources`, {
        name: options.fundingSourceName,
        plaidToken: options.plaidToken,
      })
      .then((res) => res.headers.get("location"));
  } catch (err) {
    console.error("Creating a Funding Source Failed: ", err);
  }
};

export const createOnDemandAuthorization = async () => {
  try {
    const onDemandAuthorization = await dwollaClient.post(
      "on-demand-authorizations"
    );
    const authLink = onDemandAuthorization.body._links;
    return authLink;
  } catch (err) {
    console.error("Creating an On Demand Authorization Failed: ", err);
  }
};

export const createDwollaCustomer = async (
  newCustomer: NewDwollaCustomerParams
) => {
  try {
    return await dwollaClient
      .post("customers", newCustomer)
      .then((res) => res.headers.get("location"));
  } catch (err) {
    console.error("Creating a Dwolla Customer Account Failed: ", err);
  }
};

export const createTransfer = async ({
  senderBankDocumentId,
  receiverAccountId,
  amount,
}: TransferParams) => {
  if (!DATABASE_ID || !BANK_COLLECTION_ID) {
    throw new Error(
      "Set APPWRITE_DATABASE_ID and APPWRITE_BANK_COLLECTION_ID before transferring."
    );
  }
  if (
    !/^\d+(?:\.\d{1,2})?$/.test(amount) ||
    !Number.isSafeInteger(Number(amount) * 100) ||
    Number(amount) <= 0
  ) {
    throw new Error("Enter a valid transfer amount greater than $0.");
  }

  try {
    const { account } = await createSessionClient();
    const currentUser = await account.get();
    const { database } = await createAdminClient();

    const senderBank = await database.getDocument(
      DATABASE_ID,
      BANK_COLLECTION_ID,
      senderBankDocumentId
    );
    if (senderBank.userId !== currentUser.$id) {
      throw new TransferValidationError(
        "The selected source bank does not belong to you."
      );
    }

    const receiverBanks = await database.listDocuments(
      DATABASE_ID,
      BANK_COLLECTION_ID,
      [Query.equal("accountid", [receiverAccountId])]
    );
    if (receiverBanks.documents.length !== 1) {
      throw new TransferValidationError(
        "No unique recipient bank account was found for that sharable ID."
      );
    }
    const receiverBank = receiverBanks.documents[0];

    if (
      senderBank.$id === receiverBank.$id ||
      senderBank.accountid === receiverAccountId
    ) {
      throw new TransferValidationError(
        "The recipient ID belongs to the selected source account. Use a different recipient bank account."
      );
    }
    if (
      typeof senderBank.fundingSourceUrl !== "string" ||
      typeof receiverBank.fundingSourceUrl !== "string"
    ) {
      throw new TransferValidationError(
        "The selected bank account is not ready for transfers."
      );
    }

    const requestBody = {
      _links: {
        source: {
          href: senderBank.fundingSourceUrl,
        },
        destination: {
          href: receiverBank.fundingSourceUrl,
        },
      },
      amount: {
        currency: "USD",
        value: Number(amount).toFixed(2),
      },
    };
    const transferUrl = await dwollaClient
      .post("transfers", requestBody)
      .then((res) => res.headers.get("location"));

    if (!transferUrl) {
      throw new Error("Dwolla did not return a transfer reference.");
    }

    return {
      transferUrl,
      amount: Number(amount).toFixed(2),
      senderId: senderBank.userId,
      senderBankId: senderBank.$id,
      receiverId: receiverBank.userId,
      receiverBankId: receiverBank.$id,
    };
  } catch (err) {
    if (!(err instanceof TransferValidationError)) {
      console.error("Transfer fund failed: ", err);
    }
    throw err;
  }
};

export const addFundingSource = async ({
  dwollaCustomerId,
  processorToken,
  bankName,
}: AddFundingSourceParams) => {
  try {
    // create dwolla auth link
    const dwollaAuthLinks = await createOnDemandAuthorization();

    // add funding source to the dwolla customer & get the funding source url
    const fundingSourceOptions = {
      customerId: dwollaCustomerId,
      fundingSourceName: bankName,
      plaidToken: processorToken,
      _links: dwollaAuthLinks,
    };
    return await createFundingSource(fundingSourceOptions);
  } catch (err) {
    console.error("Transfer fund failed: ", err);
  }
};