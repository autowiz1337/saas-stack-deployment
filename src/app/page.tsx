import { Button } from "@/components/ui/button";
import { sql } from "drizzle-orm";
import { auth, signIn, signOut } from "@/server/auth";
import { getDb } from "@/server/db";
import { users } from "@/server/db/schema";
import { ThemeToggler } from "@/lib/theme/ThemeToggler";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Rocket, Zap, Shield, Database, Github, ArrowRight, Star } from "lucide-react";

export const runtime = "edge";

export default async function Page() {
	const session = await auth();
	const db = getDb();
	const userCount = await db
		.select({
			count: sql<number>`count(*)`.mapWith(Number),
		})
		.from(users);

	const features = [
		{
			title: "Cloudflare D1",
			description: "Serverless SQL database on the edge for zero-latency data access.",
			icon: <Database className="w-5 h-5 text-orange-500" />,
		},
		{
			title: "NextAuth v5",
			description: "Edge-compatible authentication with built-in Google and GitHub support.",
			icon: <Shield className="w-5 h-5 text-blue-500" />,
		},
		{
			title: "Drizzle ORM",
			description: "TypeScript-first ORM with full type safety and automated migrations.",
			icon: <Zap className="w-5 h-5 text-yellow-500" />,
		},
		{
			title: "Shadcn UI",
			description: "Beautifully designed components built with Radix UI and Tailwind CSS.",
			icon: <Rocket className="w-5 h-5 text-purple-500" />,
		},
	];

	return (
		<div className="min-h-screen bg-background text-foreground font-sans antialiased">
			{/* Navbar */}
			<header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
				<div className="container mx-auto px-4 h-16 flex items-center justify-between">
					<div className="flex items-center gap-2 font-bold text-xl">
						<Zap className="w-6 h-6 text-orange-500 fill-orange-500" />
						<span>Antigravity</span>
					</div>
					<nav className="hidden md:flex items-center gap-6 text-sm font-medium">
						<a href="#" className="hover:text-primary transition-colors">Documentation</a>
						<a href="#" className="hover:text-primary transition-colors">Components</a>
						<a href="#" className="hover:text-primary transition-colors">Pricing</a>
						<a href="https://github.com/autowiz1337/saas-stack-deployment" className="text-muted-foreground hover:text-primary">
							<Github className="w-5 h-5" />
						</a>
					</nav>
					<div className="flex items-center gap-4">
						<ThemeToggler />
						{session ? (
							<div className="flex items-center gap-3">
								<Avatar className="h-8 w-8 border">
									<AvatarImage src={session.user?.image || ""} />
									<AvatarFallback>{session.user?.name?.[0] || "U"}</AvatarFallback>
								</Avatar>
								<form action={async () => { "use server"; await signOut(); }}>
									<Button variant="outline" size="sm">Sign Out</Button>
								</form>
							</div>
						) : (
							<form action={async () => { "use server"; await signIn("google"); }}>
								<Button size="sm" className="bg-orange-600 hover:bg-orange-700">Get Started</Button>
							</form>
						)}
					</div>
				</div>
			</header>

			<main className="container mx-auto px-4 pt-20 pb-16">
				{/* Hero Section */}
				<section className="text-center space-y-6 max-w-4xl mx-auto mb-20">
					<Badge variant="secondary" className="px-4 py-1 rounded-full text-sm font-medium animate-fade-in">
						<Star className="w-3 h-3 mr-2 fill-current" />
						The Ultimate SaaS Starter Kit
					</Badge>
					<h1 className="text-5xl md:text-7xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground via-foreground/80 to-muted-foreground leading-tight">
						Build at the Speed <br /> of Light
					</h1>
					<p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
						An opinionated, production-ready framework for Next.js and Cloudflare.
						Fully typesafe, edge-ready, and optimized for global scale.
					</p>
					<div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
						<Button size="lg" className="h-12 px-8 text-base bg-orange-600 hover:bg-orange-700 shadow-lg shadow-orange-500/20 group">
							Deploy to Cloudflare
							<ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
						</Button>
						<Button size="lg" variant="outline" className="h-12 px-8 text-base">
							Watch Demo
						</Button>
					</div>
				</section>

				{/* Feature Grid */}
				<section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
					{features.map((feature, i) => (
						<Card key={i} className="group hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5">
							<CardHeader>
								<div className="mb-4 p-2 w-fit rounded-lg bg-secondary group-hover:bg-primary/10 transition-colors">
									{feature.icon}
								</div>
								<CardTitle className="text-lg">{feature.title}</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-muted-foreground text-sm leading-relaxed">
									{feature.description}
								</p>
							</CardContent>
						</Card>
					))}
				</section>

				<Separator className="my-20" />

				{/* Stats Section */}
				<section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-20">
					<div className="space-y-6">
						<h2 className="text-3xl font-bold tracking-tight">Real-time Data with Cloudflare D1</h2>
						<p className="text-muted-foreground text-lg">
							Your stack is already connected to a globally distributed SQLite database.
							Monitor active users and scale effortlessly without worrying about server management.
						</p>
						<Card className="bg-secondary/50 border-none">
							<CardContent className="pt-6">
								<div className="flex items-center justify-between">
									<div className="space-y-1">
										<p className="text-sm font-medium text-muted-foreground">Active Database Users</p>
										<p className="text-4xl font-bold tracking-tighter">{userCount[0]!.count}</p>
									</div>
									<div className="h-12 w-12 rounded-full bg-orange-500/20 flex items-center justify-center">
										<Database className="w-6 h-6 text-orange-500" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<Card className="border shadow-2xl relative overflow-hidden group">
						<div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 via-transparent to-primary/5 opacity-50 group-hover:opacity-100 transition-opacity" />
						<CardHeader>
							<CardTitle>Newsletter</CardTitle>
							<CardDescription>Join our waitlist for early access to premium templates.</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4 relative z-10">
							<div className="flex space-x-2">
								<Input placeholder="name@email.com" className="bg-background/50 h-11" />
								<Button className="h-11">Subscribe</Button>
							</div>
							<p className="text-xs text-muted-foreground">
								By subscribing, you agree to our Terms of Service and Privacy Policy.
							</p>
						</CardContent>
					</Card>
				</section>
			</main>

			{/* Footer */}
			<footer className="border-t py-12 bg-secondary/20">
				<div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
					<div className="flex flex-col items-center md:items-start gap-2">
						<div className="flex items-center gap-2 font-bold tracking-tight">
							<Zap className="w-5 h-5 text-orange-500 fill-orange-500" />
							<span>Antigravity</span>
						</div>
						<p className="text-sm text-muted-foreground">© 2026 Antigravity Inc. All rights reserved.</p>
					</div>
					<div className="flex items-center gap-8 text-sm font-medium text-muted-foreground">
						<a href="#" className="hover:text-foreground transition-colors">Privacy</a>
						<a href="#" className="hover:text-foreground transition-colors">Terms</a>
						<a href="#" className="hover:text-foreground transition-colors">Cookies</a>
						<a href="https://github.com/autowiz1337/saas-stack-deployment" className="hover:text-foreground transition-colors">GitHub</a>
					</div>
				</div>
			</footer>
		</div>
	);
}
