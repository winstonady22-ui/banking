import AuthForm from "@/components/AuthForm"

const SignIn = () => {
  return (
    <section className='flex min-h-screen w-full flex-col items-center justify-start px-6 pt-6'>
      <AuthForm
    type='sign-in'
     />
    </section>
  )
}

export default SignIn