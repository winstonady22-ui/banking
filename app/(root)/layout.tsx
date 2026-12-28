import MobileNav from "@/components/MobileNav"
import Sidebar from "@/components/Sidebar"
import { getLoggedInUser } from "@/lib/actions/user.actions"
import Image from "next/image"
import Link from "next/link"
import { redirect } from "next/navigation"

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {

  const loggedIn = await getLoggedInUser();

  if(!loggedIn) redirect("/sign-in");
  const firstName =
    loggedIn.firstName?.trim() ||
    loggedIn.name?.trim().split(/\s+/)[0] ||
    loggedIn.email?.split("@")[0] ||
    "User";
  const footerUser = {
    firstName,
    email: loggedIn?.email ?? "",
  };
  const plaidUser = {
    $id: loggedIn.userId,
    name: loggedIn.name,
    dwollaCustomerId: loggedIn.dwollaCustomerId,
  };

  return (
      <main className ='flex h-screen w-full font-sans'>
        <Sidebar user={footerUser} plaidUser={plaidUser} />
        <div className='flex size-full flex-col'>
          <div className='root-layout'>
            <Link href="/" aria-label="Horizon home" className="flex items-center">
              <Image
                src="/icons/logo.svg"
                width={30}
                height={30}
                alt="Horizon"
                priority
              />
            </Link>
            <MobileNav user={footerUser} />
          </div>
          {children}        
        </div>
        
      </main>
  )
}