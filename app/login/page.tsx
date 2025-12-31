"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const router = useRouter()

  const [status, setStatus] = useState("")

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (email === "test@example.com" && password === "password") {
      toast.success("Login Successful")
      setStatus("Login Successful")
      setTimeout(() => router.push("/"), 500)
    } else {
      toast.error("Login Failed: Invalid Credentials")
      setStatus("Login Failed: Invalid Credentials")
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background">
      <form onSubmit={handleLogin} className="p-8 bg-card rounded-xl shadow-xl space-y-4 w-full max-w-md border">
        <h1 className="text-2xl font-black text-center uppercase tracking-tighter">Login to Studio</h1>
        {status && <div data-testid="login-status" className="text-center text-sm font-bold">{status}</div>}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase">Email</label>
          <Input 
            type="email" 
            placeholder="test@example.com" 
            value={email} 
            onChange={e => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase">Password</label>
          <Input 
            type="password" 
            placeholder="••••••••" 
            value={password} 
            onChange={e => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full h-12 bg-accent text-white font-bold uppercase tracking-widest">
          Sign In
        </Button>
      </form>
    </div>
  )
}
