"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { BookOpen } from "lucide-react"
import { v4 as uuidv4 } from 'uuid';
import dynamic from 'next/dynamic'

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { register } from "@/services/apiService"


const RegistrationPageComponent = () => {
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [educationalBackground, setEducationalBackground] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const router = useRouter()

  const validateEmail = (email: string) => {
    const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return re.test(email);
  };

  const validatePassword = (password: string) => {
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{6,24}$/;
    console.log(regex.test(password))
    return regex.test(password);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    if (!firstName || !lastName || !email || !password || !educationalBackground) {
      setError("All fields are required");
      setLoading(false)
      return;
    }
  
    const name = `${firstName} ${lastName}`;
    if (name.length < 2 || name.length > 50) {
      setError("Name must be between 2 and 50 characters");
      setLoading(false)
      return;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email address");
      setLoading(false)
      return;
    }
    
    if (!validatePassword(password)) {
      setError("Password must be 6-24 characters long and contain at least one lowercase letter, one uppercase letter, and one digit.");
      setLoading(false)
      return;
    }

    try {
      const response = await register({
        name: name,
        email: email,
        password: password,
        educational_background: educationalBackground,
      })

      const tokenData = response

      localStorage.setItem("authToken", tokenData.accessToken)
  
      const newSessionId = uuidv4();
      router.push(`/chat/${newSessionId}`);

    } catch (err) {
      setLoading(false)
      setError(err instanceof Error ? err.message : "An error occurred")
    }
  }

  return (
    <div className="relative h-screen bg-gray-100 overflow-hidden flex items-center justify-center">
      <Card className="w-full max-w-md mx-auto bg-white shadow-lg">
        <CardHeader className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center space-x-2">
            <BookOpen className="text-cyan-700" size={24} />
            <h1 className="text-xl font-bold text-cyan-700">Sarina</h1>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <h2 className="text-2xl font-bold mb-2">Register</h2>
          <form onSubmit={handleRegister} className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="first-name">First name</Label>
                <Input
                  id="first-name"
                  placeholder="Max"
                  required
                  className="rounded-full"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="last-name">Last name</Label>
                <Input
                  id="last-name"
                  placeholder="Robinson"
                  required
                  className="rounded-full"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="educational-background">Educational Background</Label>
              <Input
                id="educational-background"
                placeholder="e.g., Computer Science undergraduate"
                required
                className="rounded-full"
                value={educationalBackground}
                onChange={(e) => setEducationalBackground(e.target.value)}
                maxLength={200}
                disabled={loading}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                className="rounded-full"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                className="rounded-full"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
              <p className="text-sm text-gray-500">
                Password must be 6-24 characters long and contain at least one lowercase letter, one uppercase letter, and one digit.
              </p>
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button
              type="submit"
              className="w-full rounded-full bg-cyan-700 hover:bg-cyan-900"
              disabled={loading}
            >
              {loading ? "Registering..." : "Create an account"}
            </Button>
          </form>
          <div className="mt-6 text-center text-sm">
            Already have an account?{" "}
            <Link href="/login" className="text-cyan-700 hover:underline">
              Sign in
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const RegistrationPage = dynamic(() => Promise.resolve(RegistrationPageComponent), { ssr: false })

export default RegistrationPage
