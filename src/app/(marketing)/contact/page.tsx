"use client";

import * as React from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ContactPage() {
  const [sent, setSent] = React.useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1 mx-auto max-w-xl w-full px-4 py-16">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Contact Us</CardTitle>
          </CardHeader>
          <CardContent>
            {sent ? (
              <p className="text-sm text-emerald-500">
                Thank you! Your message has been received (simulated).
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Name</label>
                  <Input required placeholder="Your name" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Email</label>
                  <Input required type="email" placeholder="you@example.com" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Message</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="How can we help?"
                    className="w-full rounded-lg border border-input bg-background p-3 text-sm"
                  />
                </div>
                <Button type="submit" className="w-full">
                  Send Message
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
