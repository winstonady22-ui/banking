"use server"

import { ID } from "node-appwrite"
import { createAdminClient, createSessionClient } from "./appwrite"

const {
  APPWRITE_DATABASE_ID: DATABASE_ID,
  APPWRITE_TRANSACTION_COLLECTION_ID: TRANSACTION_COLLECTION_ID,
  APPWRITE_BANK_COLLECTION_ID: BANK_COLLECTION_ID,
} = process.env

export const createTransaction = async (
  transaction: CreateTransactionProps
) => {
  if (!DATABASE_ID || !TRANSACTION_COLLECTION_ID || !BANK_COLLECTION_ID) {
    throw new Error(
      "Set APPWRITE_DATABASE_ID, APPWRITE_TRANSACTION_COLLECTION_ID, and APPWRITE_BANK_COLLECTION_ID before saving transfer history."
    )
  }

  try {
    const { account } = await createSessionClient()
    const currentUser = await account.get()
    const { database } = await createAdminClient()

    if (transaction.senderId !== currentUser.$id) {
      throw new Error(
        "You can only save transfer history for your own account."
      )
    }

    const [senderBank, receiverBank] = await Promise.all([
      database.getDocument(
        DATABASE_ID,
        BANK_COLLECTION_ID,
        transaction.senderBankId
      ),
      database.getDocument(
        DATABASE_ID,
        BANK_COLLECTION_ID,
        transaction.receiverBankId
      ),
    ])

    if (senderBank.userId !== currentUser.$id) {
      throw new Error("The source bank account does not belong to you.")
    }
    if (receiverBank.userId !== transaction.receiverId) {
      throw new Error(
        "The recipient bank record does not match the transaction."
      )
    }

    return await database.createDocument(
      DATABASE_ID,
      TRANSACTION_COLLECTION_ID,
      ID.unique(),
      {
        channel: "online",
        category: "Transfer",
        ...transaction,
      }
    )
  } catch (error) {
    console.error("CREATE TRANSACTION ERROR:", error)
    const detail =
      error instanceof Error ? error.message : "Unknown Appwrite error."
    throw new Error(`Appwrite could not save the transfer record: ${detail}`)
  }
}
