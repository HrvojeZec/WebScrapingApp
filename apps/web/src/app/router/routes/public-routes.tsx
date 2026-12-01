import type { RouteObject } from "react-router";
import { ROUTES } from "@/shared/constants/routes";
import { AboutView } from "@/views/about/AboutView";
import { ForgotPasswordView } from "@/views/forgot-password/ForgotPasswordView";
import { HomeView } from "@/views/home/HomeView";
import { LoginView } from "@/views/login/LoginView";
import { NotFoundView } from "@/views/not-found/NotFoundView";
import { PrivacyView } from "@/views/privacy/PrivacyView";
import { ProductView } from "@/views/product/ProductView";
import { RegisterView } from "@/views/register/RegisterView";
import { ResetPasswordView } from "@/views/reset-password/ResetPasswordView";
import { SearchView } from "@/views/search/SearchView";
import { VerifyEmailView } from "@/views/verify-email/VerifyEmailView";

export const publicRoutes: RouteObject[] = [
  { path: ROUTES.home, element: <HomeView /> },
  { path: ROUTES.search, element: <SearchView /> },
  { path: ROUTES.productPattern, element: <ProductView /> },
  { path: ROUTES.about, element: <AboutView /> },
  { path: ROUTES.privacy, element: <PrivacyView /> },
  { path: ROUTES.login, element: <LoginView /> },
  { path: ROUTES.register, element: <RegisterView /> },
  { path: ROUTES.forgotPassword, element: <ForgotPasswordView /> },
  // The email links open these in any browser, signed in or not
  { path: ROUTES.resetPassword, element: <ResetPasswordView /> },
  { path: ROUTES.verifyEmail, element: <VerifyEmailView /> },
  { path: ROUTES.notFound, element: <NotFoundView /> },
];
