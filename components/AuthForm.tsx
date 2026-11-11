'use client'
import Link from 'next/link'
import React,{ useState } from 'react'
import Image from "next/image"

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import CustomInput from "@/components/CustomInput"
import { authFormSchema } from '@/lib/utils'
// import SignUp from '@/app/(auth)/sign-up/page'
// import SignIn from '@/app/(auth)/sign-in/page'
import { useRouter } from 'next/navigation'
import { Signin, Signup } from '@/lib/actions/user.actions'

//THE AUTH FORM
const AuthForm = ({ type }: { type: string }) => {
  const [user, setUser] = useState<unknown>(null)
  const [isLoading, setisLoading] = useState(false)
  const [submitMessage, setSubmitMessage] = useState("")
  const router = useRouter()

//Default values.

const formSchema = authFormSchema(type)

const form = useForm<z.infer<typeof formSchema>>({
  resolver: zodResolver(formSchema),
  mode: "onTouched",
  reValidateMode: "onChange",
  defaultValues: {
    firstName: "",
    lastName: "",
    address1: "",
    city: "",
    state: "",
    postalCode: "",
    dob: "",
    ssn: "",
    email: "",
    password: "",
  },
});

  //Defining submit handler. THIS IS WHERE I CATCH ERRORS.
  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    console.log("FORM HAS BEEN SUBMITTED");
    setisLoading(true)
    setSubmitMessage("")

    try {
      // Sign up with appwright and create a plaid token
        if (type === 'sign-up') {
        const result = await Signup(data)

        if (result?.success) {
            setUser(result.user)
        } else {
            setSubmitMessage(
                result?.message || "Signup failed. Please try again."
            )
        }
    }

      if (type === 'sign-in') {
        const result = await Signin({
          email: data.email,
          password: data.password,
        })

        if (result.success) {
          router.replace("/")
          router.refresh()
        } else {
          setSubmitMessage(result.message)
        }
      }
    } catch (error) {
      console.log(error)
      setSubmitMessage("Something went wrong. Please try again.")
    } finally {
      setisLoading(false)
    }
  }

  return (
    <section className='auth-form'>
        <header className='flex flex-col gap-5 md:gap-8'>
            <Link href="/" 
                className='
                cursor-pointer
                flex items-center'
                >
                <Image
                src="icons/logo.svg"
                width={30}
                height={30}
                alt="Horizon Banking System Logo"/>
                <h1 className='sidebar-logo text-26 font-ibm-plex-serif-bold text-black-1'>
                Horizon
                </h1>
            </Link>

            <div className='flex flex-col gap-1 md:gap-3'>
                <h1 className='text-24 lg:tex-36 
                font-semibold text-gray-900'>
                    {
                        user?"Link Account"
                        : type === 'sign-in'
                        ?'Sign-In'
                        :'Sign-Up'
                    }
                </h1>
                <p className='text-16 font-normal text-gray-600'>
                    {user
                    ?"Link your account to get started "
                    :"Please enter your details"                    }
                </p>
            </div>
        </header>
        {user ?  (
            <div className="flex flex-col gap-4">
                <p className="text-14 font-normal text-gray-600">
                    Your account is ready. Link your bank account to securely
                    view your balances and transactions.
                </p>
            </div>)
              :   (
      //THIS IS THE FORM          
            <>
                
                
            <form
            onSubmit={form.handleSubmit(
            onSubmit,
            (errors) => {
            console.log("FORM VALIDATION ERRORS:", errors);
            }
            )}
            className="space-y-5"
            >
             {submitMessage && (
                <p
                    role="status"
                    aria-live="polite"
                    className={`text-sm font-medium ${
                        submitMessage === "Form submitted successfully!"
                            ? "text-green-600"
                            : "text-red-600"
                    }`}
                >
                    {submitMessage}
                </p>
            )}    
            {type === 'sign-up' && (
                <>  
                    <div className='flex gap-4'>
                       <CustomInput
                        control={form.control}
                        name="firstName"
                        label="First Name"
                        placeholder="First Name"
                        type="text"
                    />
                    <CustomInput
                        control={form.control}
                        name="lastName"
                        label="Last Name"
                        placeholder="last Name"
                        type="text"
                    /> 
                    </div>
                    

                    <CustomInput
                        control={form.control}
                        name="address1"
                        label="Address"
                        placeholder="Enter your specific address"
                        type="text"
                    />
                    <CustomInput
                        control={form.control}
                        name="city"
                        label="City"
                        placeholder="Enter your residential city"
                        type="text"
                    />

                  <div className='flex gap-4'>
                    <CustomInput
                        control={form.control}
                        name="state"
                        label="State"
                        placeholder="Example: NY"
                        type="text"
                    />

                    <CustomInput
                        control={form.control}
                        name="postalCode"
                        label="Postal Code"
                        placeholder="Example : XXXXXX"
                        type="text"
                        />
                  </div>

                  <div className='flex gap-4'>  
                    <CustomInput
                        control={form.control}
                        name="dob"
                        label="Date of birth"
                        placeholder="YYYY-MM-DD"
                        type="text"
                    />

                    <CustomInput
                        control={form.control}
                        name="ssn"
                        label="SSN"
                        placeholder="Example: 1234"
                        type="text"
                    />
                  </div>  

                </>
            )}
            

            <CustomInput
                control={form.control}
                name="email"
                label="Email"
                placeholder="Enter your Email"
                type="Email"
                autoComplete="Email"
                />

                <CustomInput
                control={form.control}
                name="password"
                label="Password"
                placeholder="Enter your password"
                type="password"
                autoComplete={
                    type === "sign-in"
                    ? "current-password"
                    : "new-password"
                }
                />
            <div className="w-full mt-11 h-9 text-center rounded-lg bg-blue-600 text-white hover:bg-blue-700">
              <Button
                type="submit"
                disabled={isLoading}
            >
                {isLoading ? (
                    <>
                        <Loader2 size={20} className="animate-spin" />
                        <span className="ml-2">Loading...</span>
                    </>
                ) : type === 'sign-in' ? ('Sign in' )
                  : ('Sign up')}
            </Button>  
            </div>   
            
            </form>

            <footer className="flex justify-center gap-1 ">
                <p className='text-14 font-normal text-grey-600'>{type === "sign-in"
                    ? "Don't have an account?"
                    : "Already have an account?"}
                </p>

                <Link
                    className='form-link'
                    href={type === "sign-in" ? "/sign-up" : "/sign-in"}
                >
                    {type === "sign-in" ? "Sign up" : "Sign in"}
                </Link>
            </footer>    


             </>
                 )}  
    </section>
  )
}

export default AuthForm