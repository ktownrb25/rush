import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Mail, MessageSquare, Send, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useSubmitContactInquiry } from "../hooks/useQueries";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [inquiryType, setInquiryType] = useState("");
  const [message, setMessage] = useState("");

  const submitMutation = useSubmitContactInquiry();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !inquiryType || !message.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }
    try {
      await submitMutation.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        company: company.trim(),
        inquiryType,
        message: message.trim(),
      });
      toast.success("Inquiry submitted successfully! We'll be in touch soon.");
      setName("");
      setEmail("");
      setCompany("");
      setInquiryType("");
      setMessage("");
    } catch {
      toast.error("Failed to submit inquiry. Please try again later.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero banner */}
      <div className="bg-card border-b border-border/40 py-10">
        <div className="container max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-primary neon-glow-orange mb-3">
            Contact / Licensing
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed max-w-2xl">
            Have a licensing or partnership question? Reach out directly to{" "}
            <strong className="text-primary">Corey M Tilton</strong>, founder
            and creator of Rush. Fill out the form below and we&apos;ll get back
            to you as soon as possible.
          </p>
        </div>
      </div>

      <div className="container max-w-3xl py-10">
        <Card className="border border-border/40 bg-card shadow-lg">
          <CardContent className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Full Name */}
              <div className="space-y-2">
                <Label htmlFor="contact-name" className="text-foreground">
                  Full Name <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="contact-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="pl-10 bg-background border-border/60 focus-visible:ring-primary"
                    data-ocid="contact.input.name"
                    required
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="contact-email" className="text-foreground">
                  Email Address <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="pl-10 bg-background border-border/60 focus-visible:ring-primary"
                    data-ocid="contact.input.email"
                    required
                  />
                </div>
              </div>

              {/* Company */}
              <div className="space-y-2">
                <Label htmlFor="contact-company" className="text-foreground">
                  Company / Organization
                </Label>
                <Input
                  id="contact-company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Optional"
                  className="bg-background border-border/60 focus-visible:ring-primary"
                  data-ocid="contact.input.company"
                />
              </div>

              {/* Inquiry Type */}
              <div className="space-y-2">
                <Label htmlFor="contact-type" className="text-foreground">
                  Inquiry Type <span className="text-destructive">*</span>
                </Label>
                <Select value={inquiryType} onValueChange={setInquiryType}>
                  <SelectTrigger
                    id="contact-type"
                    className="bg-background border-border/60 focus:ring-primary"
                    data-ocid="contact.select.inquiry_type"
                  >
                    <SelectValue placeholder="Select inquiry type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Licensing Inquiry">
                      Licensing Inquiry
                    </SelectItem>
                    <SelectItem value="Partnership Opportunity">
                      Partnership Opportunity
                    </SelectItem>
                    <SelectItem value="General">General</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Message */}
              <div className="space-y-2">
                <Label htmlFor="contact-message" className="text-foreground">
                  Message <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <MessageSquare className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Textarea
                    id="contact-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your licensing or partnership question..."
                    className="pl-10 min-h-[140px] bg-background border-border/60 focus-visible:ring-primary resize-y"
                    data-ocid="contact.input.message"
                    required
                  />
                </div>
              </div>

              {/* Submit */}
              <Button
                type="submit"
                disabled={submitMutation.isPending}
                className="w-full bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
                data-ocid="contact.submit_button"
              >
                <Send className="h-4 w-4 mr-2" />
                {submitMutation.isPending ? "Submitting..." : "Submit Inquiry"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Footer note */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          All inquiries are reviewed by the Rush team. For urgent matters,
          please include &quot;URGENT&quot; in your message subject.
        </p>
      </div>
    </div>
  );
}
