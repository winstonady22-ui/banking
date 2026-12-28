"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import * as z from "zod"

import { createTransfer } from "@/lib/actions/dwolla.actions"
import { decryptId } from "@/lib/utils"

import { BankDropdown } from "./BankDropdown"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Textarea } from "./ui/textarea"
import { createTransaction } from "@/lib/actions/transaction.actions"

const formSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  name: z
    .string()
    .trim()
    .max(140, "Transfer note must be 140 characters or less"),
  amount: z
    .string()
    .trim()
    .regex(
      /^\d+(?:\.\d{1,2})?$/,
      "Enter an amount with up to two decimal places"
    )
    .refine(
      (amount) =>
        Number(amount) > 0 && Number.isSafeInteger(Number(amount) * 100),
      "Enter an amount greater than $0"
    ),
  senderBank: z.string().min(1, "Please select a bank account"),
  sharableId: z
    .string()
    .trim()
    .min(8, "Enter a valid sharable ID")
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, "Enter a valid sharable ID"),
})

const PaymentTransferForm = ({ accounts }: PaymentTransferFormProps) => {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [resultMessage, setResultMessage] = useState<{
    type: "success" | "error" | "warning"
    text: string
  } | null>(null)
  const [transferAcceptedWithoutHistory, setTransferAcceptedWithoutHistory] =
    useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      amount: "",
      senderBank: accounts[0]?.appwriteItemId ?? "",
      sharableId: "",
    },
  })

  const submit = async (data: z.infer<typeof formSchema>) => {
    if (isLoading || transferAcceptedWithoutHistory) return

    setIsLoading(true)
    setResultMessage(null)
    let transferAccepted = false

    try {
      const receiverAccountId = decryptId(data.sharableId)
      if (!receiverAccountId) {
        throw new Error("The sharable ID is invalid.")
      }

      const transfer = await createTransfer({
        senderBankDocumentId: data.senderBank,
        receiverAccountId,
        amount: Number(data.amount).toFixed(2),
      })
      // create transfer
      if (!transfer?.transferUrl) {
        throw new Error("The transfer could not be started. Please try again.")
      }
      transferAccepted = true

      // create transfer transaction
      const transaction = {
        name: data.name,
        amount: transfer.amount,
        senderId: transfer.senderId,
        senderBankId: transfer.senderBankId,
        receiverId: transfer.receiverId,
        receiverBankId: transfer.receiverBankId,
        email: data.email,
      }

      try {
        const newTransaction = await createTransaction(transaction)
        if (!newTransaction?.$id) {
          throw new Error("Appwrite did not confirm the transaction record.")
        }

        if (newTransaction) {
          form.reset();
          router.push("/");
        }

        setResultMessage({
          type: "success",
          text: `Transfer of $${transaction.amount} was submitted and saved.`,
        })
        form.reset({
          name: "",
          email: "",
          amount: "",
          senderBank: accounts[0]?.appwriteItemId ?? "",
          sharableId: "",
        })
        router.refresh()
      } catch (error) {
        console.error(
          "Dwolla accepted the transfer, but Appwrite could not save its history:",
          error
        )
        setTransferAcceptedWithoutHistory(true)
        setResultMessage({
          type: "warning",
          text: "Dwolla accepted the transfer, but Appwrite could not save its history. Do not submit this transfer again. Check the Appwrite transaction collection and error details.",
        })
      }
    } catch (error) {
      setResultMessage({
        type: transferAccepted ? "warning" : "error",
        text: transferAccepted
          ? "Dwolla accepted the transfer, but saving its history failed. Do not submit this transfer again."
          : error instanceof Error
            ? error.message
            : "The transfer could not be completed. Please try again.",
      })
      if (transferAccepted) setTransferAcceptedWithoutHistory(true)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(submit)}
      className="flex flex-col"
      noValidate
    >
      {resultMessage && (
        <p
          role={resultMessage.type === "success" ? "status" : "alert"}
          className={
            resultMessage.type === "error"
              ? "mb-4 text-14 font-medium text-red-600"
              : resultMessage.type === "warning"
                ? "mb-4 text-14 font-medium text-amber-700"
                : "mb-4 text-14 font-medium text-green-700"
          }
        >
          {resultMessage.text}
        </p>
      )}
      <Controller
        control={form.control}
        name="senderBank"
        render={({ field, fieldState }) => (
          <div className="border-t border-gray-200">
            <div className="payment-transfer_form-item pt-5 pb-6">
              <div className="payment-transfer_form-content">
                <label className="text-14 font-medium text-gray-700">
                  Select Source Bank
                </label>
                <p className="text-12 font-normal text-gray-600">
                  Select the bank account you want to transfer funds from
                </p>
              </div>
              <div className="flex w-full flex-col">
                {accounts.length > 0 ? (
                  <BankDropdown
                    accounts={accounts}
                    value={field.value}
                    onChange={field.onChange}
                    otherStyles="!w-full"
                  />
                ) : (
                  <p className="text-14 text-red-600">
                    Connect a bank account before making a transfer.
                  </p>
                )}
                {fieldState.error && (
                  <p role="alert" className="text-12 text-red-500">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      />

      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <div className="border-t border-gray-200">
            <div className="payment-transfer_form-item pt-5 pb-6">
              <div className="payment-transfer_form-content">
                <label
                  htmlFor="transfer-note"
                  className="text-14 font-medium text-gray-700"
                >
                  Transfer Note (Optional)
                </label>
                <p className="text-12 font-normal text-gray-600">
                  Please provide any additional information or instructions
                  related to the transfer
                </p>
              </div>
              <div className="flex w-full flex-col">
                <Textarea
                  id="transfer-note"
                  placeholder="Write a short note here"
                  className="input-class"
                  {...field}
                />
                {fieldState.error && (
                  <p role="alert" className="text-12 text-red-500">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      />

      <div className="payment-transfer_form-details">
        <h2 className="text-18 font-semibold text-gray-900">
          Bank account details
        </h2>
        <p className="text-16 font-normal text-gray-600">
          Enter the bank account details of the recipient
        </p>
      </div>

      <Controller
        control={form.control}
        name="email"
        render={({ field, fieldState }) => (
          <div className="border-t border-gray-200">
            <div className="payment-transfer_form-item py-5">
              <label
                htmlFor="recipient-email"
                className="w-full max-w-[280px] text-14 font-medium text-gray-700"
              >
                Recipient&apos;s Email Address
              </label>
              <div className="flex w-full flex-col">
                <Input
                  id="recipient-email"
                  type="email"
                  placeholder="ex: johndoe@gmail.com"
                  className="input-class"
                  {...field}
                />
                {fieldState.error && (
                  <p role="alert" className="text-12 text-red-500">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      />

      <Controller
        control={form.control}
        name="sharableId"
        render={({ field, fieldState }) => (
          <div className="border-t border-gray-200">
            <div className="payment-transfer_form-item pt-6 pb-5">
              <label
                htmlFor="recipient-sharable-id"
                className="w-full max-w-[280px] text-14 font-medium text-gray-700"
              >
                Receiver&apos;s Plaid Sharable Id
              </label>
              <div className="flex w-full flex-col">
                <Input
                  id="recipient-sharable-id"
                  placeholder="Enter the public account number"
                  className="input-class"
                  {...field}
                />
                {fieldState.error && (
                  <p role="alert" className="text-12 text-red-500">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      />

      <Controller
        control={form.control}
        name="amount"
        render={({ field, fieldState }) => (
          <div className="border-y border-gray-200">
            <div className="payment-transfer_form-item py-5">
              <label
                htmlFor="transfer-amount"
                className="w-full max-w-[280px] text-14 font-medium text-gray-700"
              >
                Amount
              </label>
              <div className="flex w-full flex-col">
                <Input
                  id="transfer-amount"
                  inputMode="decimal"
                  placeholder="ex: 5.00"
                  className="input-class"
                  {...field}
                />
                {fieldState.error && (
                  <p role="alert" className="text-12 text-red-500">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      />

      <div className="payment-transfer_btn-box">
        <Button
          type="submit"
          className="payment-transfer_btn"
          disabled={
            isLoading || accounts.length === 0 || transferAcceptedWithoutHistory
          }
        >
          {isLoading ? (
            <>
              <Loader2 size={20} className="animate-spin" /> &nbsp; Sending...
            </>
          ) : (
            "Transfer Funds"
          )}
        </Button>
      </div>
    </form>
  )
}

export default PaymentTransferForm
