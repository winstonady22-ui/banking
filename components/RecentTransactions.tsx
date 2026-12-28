import Link from 'next/dist/client/link'
import React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BankTabItem } from './ui/BankTabitem'
import BankInfo from './BankInfo'
import TransactionsTable from './TransactionsTable'
import PlaidLink from './PlaidLink'
import { Pagination } from './Pagination'

const RecentTransactions = ({
  accounts,
  transactions = [],
  appwriteItemId,
  plaidUser,
  page = 1,
}: RecentTransactionsProps
) => {

  const rowPerPage = 10;
  const totalPages = Math.max(1, Math.ceil(transactions.length / rowPerPage));
  const currentPage = Math.min(Math.max(page, 1), totalPages);

  const indexOfLastTransaction = currentPage * rowPerPage;
  const indexOfFirstTransaction = indexOfLastTransaction - rowPerPage;

  const currentTransactions = transactions.slice(indexOfFirstTransaction, indexOfLastTransaction);

  return (
    <section className="recent-transactions">
     <header className="flex items-center justify-between"> 
      <h2 className="recent-transactions-label">Recent transactions</h2>
      <div className="flex items-center gap-3">
        {appwriteItemId && (
          <PlaidLink
            user={plaidUser}
            bankDocumentId={appwriteItemId}
          />
        )}
        <Link href={`/transaction-history/?id=${appwriteItemId}`} className="view-all-btn">View All</Link>
      </div>
    </header>

    <Tabs value={appwriteItemId ?? ""} className="w-full">
      <TabsList className="recent-transactions-tablist">
        {accounts.map((account: Account) => (
          <TabsTrigger key={account.id} value={account.appwriteItemId}>
            <BankTabItem
              key={account.id}
              account={account}
              appwriteItemId={appwriteItemId}
            />
          </TabsTrigger>
        ))}
      </TabsList>
      {accounts.map((account: Account) => (
        <TabsContent 
        key={account.id} 
        value={account.appwriteItemId}
        className ="space-y-4"
        >
         <BankInfo
            account={account}
            appwriteItemId={appwriteItemId}
            type="full"
            />

         <TransactionsTable
          transactions={currentTransactions}
         />
        
        
        {totalPages > 1 && (
          <div className='my-4 w-full'>
            <Pagination 
                      totalPages={totalPages}
                      page={currentPage}
                    />
          </div>) }
        
        </TabsContent>
      ))}
    </Tabs>
    </section>
  )
}

export default RecentTransactions