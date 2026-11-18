'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Button } from './ui/button'
import { PlaidLinkOnSuccess, PlaidLinkOptions, usePlaidLink } from 'react-plaid-link'
import { useRouter } from 'next/navigation'
import { createLinkToken, exchangePublicToken, logoutAccount } from '@/lib/actions/user.actions'
import Image from 'next/image'

const PlaidLink = ({ user, variant }: PlaidLinkProps) => {
  const router = useRouter();

  const [token, setToken] = useState('');
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const getLinkToken = async () => {
      try {
        const data = await createLinkToken(user);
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
  }, [user]);

 const onSuccess = useCallback<PlaidLinkOnSuccess>(async (public_token) => {
   if (!public_token) return;

    setErrorMessage("");

    try {
      const result = await exchangePublicToken({
        publicToken: public_token,
        user,
      });

      if (!result?.publicTokenExchange) {
        throw new Error("We couldn't save the bank connection. Please try again.");
      }

      await logoutAccount();
      router.replace("/sign-in");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We couldn't save the bank connection. Please try again."
      );
    }
  }, [router, user])
  
  const config: PlaidLinkOptions = {
    token,
    onSuccess
  }

  const { open, ready } = usePlaidLink(config);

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
          Connect bank
        </Button>
      ): variant === 'ghost' ? (
        <Button onClick={() => open()} variant="ghost" className="plaidlink-ghost">
          <Image
            src="/icons/connect-bank.svg"
            alt="Connect bank"
            width={24}
            height={24}
          />
          <p className="hidden text-16 font-semibold text-black-2 xl:block">Connect bank</p>
        </Button>
      ): (
        <Button onClick={() => open()} className="plaidlink-default">
          <Image
            src="/icons/connect-bank.svg"
            alt="Connect bank"
            width={24}
            height={24}
          />
          <p className="text-16 font-semibold text-black-2">Connect bank</p>
        </Button>
      )}
    </>
  )
}

export default PlaidLink