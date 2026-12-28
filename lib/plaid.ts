import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid/legacy';

if (process.env.PLAID_ENV && process.env.PLAID_ENV !== "Sandbox") {
  throw new Error(
    "This app is configured for Plaid Sandbox only. Set PLAID_ENV=sandbox and use Sandbox credentials."
  );
}

const configuration = new Configuration({
  basePath: PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

export const plaidClient = new PlaidApi(configuration);