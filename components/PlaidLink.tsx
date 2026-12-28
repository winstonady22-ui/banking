'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Button } from './ui/button'
import { PlaidLinkOnSuccess, PlaidLinkOptions, usePlaidLink } from 'react-plaid-link'
import { useRouter } from 'next/navigation'
import {
  createLinkToken,
  createTransactionsConsentLinkToken,
  exchangePublicToken,
} from '@/lib/actions/user.actions'
import Image from 'next/image'

const PlaidLink = ({ user, variant, bankDocumentId }: PlaidLinkProps) => {
  const router = useRouter();

  const [token, setToken] = useState('');
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const getLinkToken = async () => {
      try {
        const data = bankDocumentId
          ? await createTransactionsConsentLinkToken({ bankDocumentId })
          : await createLinkToken(user);
        if (!data?.linkToken) {
          throw new Error("Unable to start bank linking. Please try again.");
        }

        if (!cancelled) setToken(data.linkToken);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : "Unable to start bank linking."
          );
        }
      }
    }

    getLinkToken();
    return () => {
      cancelled = true;
    };
  }, [bankDocumentId, user]);

 const onSuccess = useCallback<PlaidLinkOnSuccess>(async (publicToken) => {
   if (bankDocumentId) {
     setErrorMessage("");
     router.refresh();
     return;
   }

   if (!publicToken) return;

    setErrorMessage("");

    try {
      const result = await exchangePublicToken({
        publicToken,
        user,
      });

      if (!result?.publicTokenExchange) {
        throw new Error("We couldn't save the bank connection. Please try again.");
      }

      router.replace("/");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We couldn't save the bank connection. Please try again."
      );
    }
  }, [bankDocumentId, router, user])
  
  const config: PlaidLinkOptions = {
    token,
    onSuccess
  }

  const { open, ready } = usePlaidLink(config);
  const buttonLabel = bankDocumentId
    ? "Grant transaction access"
    : "Connect bank";

  return (
    <>
      {errorMessage && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {errorMessage}
        </p>
      )}
      {variant === 'primary' ? (
        <Button
          onClick={() => open()}
          disabled={!ready}
          className="plaidlink-primary"
        >
          {buttonLabel}
        </Button>
      ): variant === 'ghost' ? (
        <Button
          onClick={() => open()}
          disabled={!ready}
          variant="ghost"
          className="plaidlink-ghost"
        >
          <Image
            src="/icons/connect-bank.svg"
            alt="Connect bank"
            width={24}
            height={24}
          />
          <p className="sidebar-label">{buttonLabel}</p>
        </Button>
      ): (
        <Button onClick={() => open()} disabled={!ready} className="plaidlink-default">
          <Image
            src="/icons/connect-bank.svg"
            alt="Connect bank"
            width={24}
            height={24}
          />
          <p className="text-[16px] font-semibold text-black-2">{buttonLabel}</p>
        </Button>
      )}
    </>
  )
}

export default PlaidLink