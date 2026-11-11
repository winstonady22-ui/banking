import HeaderBox from '@/components/HeaderBox'
import React from 'react'
import TotalBalanceBox from '@/components/TotalBalanceBox'
import RightSidebar from '@/components/RightSidebar';
import { getLoggedInUser } from '@/lib/actions/user.actions';
import { redirect } from 'next/navigation'

const banks: (Bank & Account)[] = [
  {
    $id: 'demo-bank-1',
    id: 'demo-account-1',
    accountId: 'demo-account-1',
    bankId: 'demo-bank-1',
    accessToken: '',
    fundingSourceUrl: '',
    userId: 'demo-user',
    sharableId: 'demo-account-1',
    availableBalance: 123.5,
    currentBalance: 123.5,
    officialName: 'Demo Bank Account',
    mask: '1234',
    institutionId: 'demo-institution',
    name: 'Demo Bank',
    type: 'depository',
    subtype: 'checking',
    appwriteItemId: 'demo-bank-1',
  },
  {
    $id: 'demo-bank-2',
    id: 'demo-account-2',
    accountId: 'demo-account-2',
    bankId: 'demo-bank-2',
    accessToken: '',
    fundingSourceUrl: '',
    userId: 'demo-user',
    sharableId: 'demo-account-2',
    availableBalance: 500.5,
    currentBalance: 500.5,
    officialName: 'Demo Savings Account',
    mask: '5678',
    institutionId: 'demo-institution',
    name: 'Demo Savings',
    type: 'depository',
    subtype: 'savings',
    appwriteItemId: 'demo-bank-2',
  },
];

const Home = async () => {
const loggedInUser = await getLoggedInUser();
if (!loggedInUser) redirect("/sign-in")

  const nameParts = (loggedInUser?.name || 'Guest User').split(' ');
  const firstName = nameParts[0] || 'Guest';
  const lastName = nameParts.slice(1).join(' ') || '';

const userProfile = {
    firstName,
    lastName,
    email: loggedInUser?.email || '',
  };
    return (
      <section className='home'>
        <div className='home-content'>
          <header className='home-header'>
            <HeaderBox
              type='greeting'
              title='Welcome'
              user={firstName}
              subtext='Access and manage your accounts transactions efficiently.'
            />

            <TotalBalanceBox 
              accounts={[]}
              totalBanks={1}
              totalCurrentBalance={1250.35}
            />

          </header>

          RECENT TRANSACTIONS
        </div>

        <RightSidebar
          user={userProfile} 
          transactions={[]}
          banks={banks}
        />
      </section>
    )
  }
export default Home;