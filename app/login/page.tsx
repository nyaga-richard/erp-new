"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";

import {
  Building2,
  Loader2,
  LogIn,
  ShieldAlert,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from "@/components/ui/field";


interface LoginCompany {
  id: number | string;
  name: string;
  legal_name?: string | null;
  currency_code?: string | null;
}


/**
 * Response when the user has not selected
 * a company yet.
 */
interface CompanySelectionResponse {
  message: string;
  requires_company_selection: true;
  companies: LoginCompany[];
}


/**
 * Response after a company has been selected.
 */
interface LoginSuccessResponse {
  message: string;
  token: string;

  user: {
    id: number;
    full_name?: string;
    email: string;
    role: string;
    permissions: string[];

    company_id: number;
    company_name: string;

    company: LoginCompany;

    companies?: LoginCompany[];
  };
}


export default function LoginPage() {
  const router = useRouter();

  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [companyId, setCompanyId] = useState("");

  const [companies, setCompanies] = useState<
    LoginCompany[]
  >([]);

  const [error, setError] = useState<string | null>(
    null
  );

  const [isSubmitting, setIsSubmitting] =
    useState(false);


  /**
   * Automatically select the company when
   * the user only belongs to one company.
   */
  useEffect(() => {
    if (companies.length === 1) {
      setCompanyId(String(companies[0].id));
    }
  }, [companies]);


  const handleCompanyChange = (
    value: string | null
  ) => {
    setCompanyId(value ?? "");
    setError(null);
  };


  const handleLogin = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError(null);


    // ------------------------------------------------
    // Validate credentials
    // ------------------------------------------------

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }

    if (!password) {
      setError("Password is required.");
      return;
    }


    // ------------------------------------------------
    // If companies are already loaded, require
    // company selection.
    // ------------------------------------------------

    if (
      companies.length > 0 &&
      !companyId
    ) {
      setError(
        "Please select a company to continue."
      );
      return;
    }


    setIsSubmitting(true);


    try {

      // ------------------------------------------------
      // LOGIN REQUEST
      // ------------------------------------------------

      const requestBody: {
        email: string;
        password: string;
        company_id?: number;
      } = {
        email: email.trim(),
        password,
      };


      /**
       * On the second request, send the selected
       * company.
       */
      if (companyId) {
        requestBody.company_id =
          Number(companyId);
      }


      const data = await apiFetch<
        | CompanySelectionResponse
        | LoginSuccessResponse
      >(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify(requestBody),
        }
      );


      // ------------------------------------------------
      // COMPANY SELECTION REQUIRED
      // ------------------------------------------------

      if (
        "requires_company_selection" in data &&
        data.requires_company_selection === true
      ) {

        if (
          !data.companies ||
          data.companies.length === 0
        ) {
          throw new Error(
            "You are not assigned to any company."
          );
        }


        /**
         * Store companies in state.
         */
        setCompanies(data.companies);


        /**
         * If only one company exists,
         * automatically select it.
         */
        if (data.companies.length === 1) {
          setCompanyId(
            String(data.companies[0].id)
          );
        }


        /**
         * Don't show an error here.
         *
         * The user simply needs to choose
         * a company.
         */
        return;
      }


      // ------------------------------------------------
      // LOGIN SUCCESSFUL
      // ------------------------------------------------

      if (
        !("token" in data) ||
        !data.token ||
        !("user" in data) ||
        !data.user
      ) {
        throw new Error(
          "Invalid login response from server."
        );
      }


      /**
       * Store authenticated user and token.
       */
      login(
        data.token,
        data.user
      );


      /**
       * Go to the admin application.
       */
      router.push("/admin/users");

    } catch (err: any) {

      console.error(
        "Login error:",
        err
      );

      setError(
        err?.message ||
          "Failed to log in. Please check your credentials."
      );

    } finally {

      setIsSubmitting(false);

    }
  };


  const selectedCompany =
    companies.find(
      (company) =>
        String(company.id) === companyId
    );


  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">

      <Card className="w-full max-w-md shadow-sm">

        <CardHeader className="space-y-3">

          {/* Logo */}

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Building2 className="h-6 w-6 text-primary" />
          </div>


          {/* Heading */}

          <div className="space-y-1 text-center">

            <CardTitle className="text-2xl font-bold tracking-tight">
              Admin Portal
            </CardTitle>

            <CardDescription>
              {companies.length > 0
                ? "Select the company you want to manage"
                : "Sign in to manage your accounting system"}
            </CardDescription>

          </div>

        </CardHeader>


        <CardContent>

          <form
            onSubmit={handleLogin}
            className="space-y-5"
          >

            {/* ERROR */}

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">

                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />

                <span>{error}</span>

              </div>
            )}


            <FieldSet>

              <FieldGroup>

                {/* EMAIL */}

                <Field>

                  <FieldLabel htmlFor="email">
                    Email
                  </FieldLabel>

                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@example.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    disabled={
                      isSubmitting
                    }
                    required
                  />

                </Field>


                {/* PASSWORD */}

                <Field>

                  <FieldLabel htmlFor="password">
                    Password
                  </FieldLabel>

                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) =>
                      setPassword(
                        e.target.value
                      )
                    }
                    disabled={
                      isSubmitting
                    }
                    required
                  />

                </Field>


                {/* COMPANY */}

                {companies.length > 0 && (
                  <Field>

                    <FieldLabel htmlFor="company">
                      Company
                    </FieldLabel>

                    <Select
                      value={
                        companyId ||
                        undefined
                      }
                      onValueChange={
                        handleCompanyChange
                      }
                      disabled={
                        isSubmitting
                      }
                    >

                      <SelectTrigger
                        id="company"
                        className="w-full"
                      >

                        <SelectValue placeholder="Select a company" />

                      </SelectTrigger>


                      <SelectContent>

                        {companies.map(
                          (company) => (

                            <SelectItem
                              key={String(
                                company.id
                              )}
                              value={String(
                                company.id
                              )}
                            >

                              {company.name}

                            </SelectItem>

                          )
                        )}

                      </SelectContent>

                    </Select>


                    {/* Selected company information */}

                    {selectedCompany && (
                      <p className="text-xs text-muted-foreground">
                        {selectedCompany.legal_name &&
                        selectedCompany.legal_name !==
                          selectedCompany.name
                          ? selectedCompany.legal_name
                          : "Company selected"}
                      </p>
                    )}

                  </Field>
                )}


                {/* LOGIN */}

                <Button
                  type="submit"
                  className="w-full gap-2"
                  disabled={
                    isSubmitting ||
                    (companies.length > 0 &&
                      !companyId)
                  }
                >

                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />

                      {companies.length > 0
                        ? "Continue"
                        : "Sign In"}
                    </>
                  )}

                </Button>

              </FieldGroup>

            </FieldSet>

          </form>

        </CardContent>

      </Card>

    </div>
  );
}