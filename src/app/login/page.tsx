"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { jwtDecode } from 'jwt-decode';
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { transformSnakeToCamel } from "@/utils/typeUtils"
import { useRouter } from 'next/navigation'
import { login } from "@/services/apiService"
import { redirectToLatestSession } from '@/utils/sessionUtils';
import dynamic from 'next/dynamic'

const LoginPageComponent = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
        try {
            const decodedToken = jwtDecode<{ username: string }>(token);
            if (decodedToken && decodedToken.username) {
              setLoading(true); 
              setIsLoggedIn(true);
              redirectToLatestSession(router);
            }
        } catch (err) {
            console.error('Invalid token:', err);
            localStorage.removeItem('authToken');
        }
    }
  }, [router, isLoggedIn]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true); // Set loading to true when form is submitted

    try {
      const response = await login(email,password);

      const token = response;// : Token = response;
      if (!token) {
        throw new Error('Received null or undefined token');
      }

      const transformedToken = transformSnakeToCamel(token);
      if (!transformedToken || !transformedToken.accessToken) {
        setLoading(false); // Reset loading to false if an error occurs
        throw new Error('Invalid token structure');
      }

      localStorage.setItem('authToken', transformedToken.accessToken);
  
      // Decode the token to extract the username
      const decodedToken = jwtDecode<{ username: string }>(transformedToken.accessToken);
      if (!decodedToken || !decodedToken.username) {
        setLoading(false); // Reset loading to false if an error occurs
        throw new Error('Invalid token: username not found');
      }

      const username = decodedToken.username;
      localStorage.setItem('userName', username);
  
      setIsLoggedIn(true);
  
    } catch (err) {
      setLoading(false); // Reset loading to false if an error occurs
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  };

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
          <h2 className="text-2xl font-bold mb-2">Login</h2>
          <form onSubmit={handleLogin} className="grid gap-4">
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
                disabled={loading} // Disable input when loading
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
                disabled={loading} // Disable input when loading
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button
              type="submit"
              className="w-full rounded-full bg-cyan-700 hover:bg-cyan-900"
              disabled={loading} // Disable button when loading
            >
              {loading ? "Logging in..." : "Login"}
            </Button>
          </form>
          <div className="mt-6 text-center text-sm">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-cyan-700 hover:underline">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const LoginPage = dynamic(() => Promise.resolve(LoginPageComponent), { ssr: false })

export default LoginPage