import HeaderBox from "@/components/HeaderBox";
import TotalBalanceBox from "@/components/TotalBalanceBox";
import RightSidebar from "@/components/RightSidebar";
import { getLoggedInUser } from "@/lib/actions/user.actions";
import { getAccount, getAccounts } from "@/lib/bank.actions";
import RecentTransactions from "@/components/RecentTransactions";


const Home = async ({ searchParams }: SearchParamProps) => {
  const { id, page } = await searchParams;
  const pageParam = Array.isArray(page) ? page[0] : page;
  const parsedPage = Number(pageParam);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const loggedIn = await getLoggedInUser();
  if (!loggedIn) return;

  const accounts = await getAccounts({ userId: loggedIn.userId });
  const accountsData = accounts?.data ?? [];

  const appwriteItemId =
    (Array.isArray(id) ? id[0] : id) || accountsData[0]?.appwriteItemId;

  const account = appwriteItemId
    ? await getAccount({ appwriteItemId })
    : null;

  return (
    <section className="home">
      <div className="home-content">
        <header className="home-header">
          <HeaderBox
            type="greeting"
            title="Welcome"
            user={
              loggedIn?.firstName ||
              loggedIn?.firstName?.split(" ")[0] ||
              loggedIn?.email?.split("@")[0] ||
              "User"
            }
            subtext="Access and manage your account and transactions efficiently."
          />

          <TotalBalanceBox
            accounts={accountsData}
            totalBanks={accounts?.totalBanks}
            totalCurrentBalance={accounts?.totalCurrentBalance}
          />
        </header>

        <RecentTransactions
        accounts={accountsData}
        transactions={account?.transactions ?? []}
        appwriteItemId={appwriteItemId}
        plaidUser={{
          $id: loggedIn.userId,
          name: loggedIn.name,
          dwollaCustomerId: loggedIn.dwollaCustomerId,
        }}
        page={currentPage}
        />
      </div>

      <RightSidebar
        user={loggedIn}
        plaidUser={{
          $id: loggedIn.userId,
          name: loggedIn.name,
          dwollaCustomerId: loggedIn.dwollaCustomerId,
        }}
        banks={accountsData?.slice(0, 2)}
        transactions={account?.transactions ?? []}
      />
    </section>
  );
};

export default Home;
