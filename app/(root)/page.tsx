import HeaderBox from "@/components/HeaderBox";
import TotalBalanceBox from "@/components/TotalBalanceBox";
import RightSidebar from "@/components/RightSidebar";
import { getLoggedInUser } from "@/lib/actions/user.actions";
import { redirect } from "next/navigation";
import { getAccounts } from "@/lib/bank.actions";

const Home = async () => {
  const loggedIn = await getLoggedInUser();
  if (!loggedIn) redirect("/sign-in");

  const accounts = await getAccounts({ userId: loggedIn.userId });
  const accountData: Account[] = accounts?.data ?? [];

  const firstName =
    loggedIn.firstName ||
    loggedIn.name?.split(" ")[0] ||
    loggedIn.email?.split("@")[0] ||
    "User";
  const lastName =
    loggedIn.lastName || loggedIn.name?.split(" ").slice(1).join(" ") || "";

  return (
    <section className="home">
      <div className="home-content">
        <header className="home-header">
          <HeaderBox
            type="greeting"
            title="Welcome"
            user={firstName}
            subtext="Access and manage your account and transactions efficiently."
          />

          <TotalBalanceBox
            accounts={accountData}
            totalBanks={accounts?.totalBanks ?? accountData.length}
            totalCurrentBalance={accounts?.totalCurrentBalance ?? 0}
          />
        </header>

        {accountData.length === 0 ? (
          <p className="mt-6 text-gray-600">
            No bank accounts connected yet.
          </p>
        ) : (
          <h2 className="mt-6 text-lg font-semibold">Recent Transactions</h2>
        )}
      </div>

      <RightSidebar
        user={{
          firstName,
          lastName,
          email: loggedIn.email ?? "",
        }}
        banks={accountData}
      />
    </section>
  );
};

export default Home;
