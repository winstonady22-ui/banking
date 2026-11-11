import Image from "next/image"

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <main className="flex min-h-screen w-full">
      <div className="flex w-full items-center justify-center px-6 lg:w-1/2">
      {children}
      </div>

      <aside className="relative hidden min-h-screen w-1/2 items-center justify-center bg-sky-50 lg:flex">
        <Image
          src="/icons/auth-image.svg"
          alt="Horizon banking dashboard"
          width={500}
          height={500}
          priority
          className="h-auto w-full max-w-[600px] object-contain p-8"
        />
      </aside>
    </main>
  )
}