import type { RouteObject } from "react-router";
import { ROUTES } from "@/shared/constants/routes";
import { AboutView } from "@/views/about/AboutView";
import { HomeView } from "@/views/home/HomeView";
import { LoginView } from "@/views/login/LoginView";
import { NotFoundView } from "@/views/not-found/NotFoundView";
import { ProductView } from "@/views/product/ProductView";
import { RegisterView } from "@/views/register/RegisterView";
import { SearchView } from "@/views/search/SearchView";

export const publicRoutes: RouteObject[] = [
  { path: ROUTES.home, element: <HomeView /> },
  { path: ROUTES.search, element: <SearchView /> },
  { path: ROUTES.productPattern, element: <ProductView /> },
  { path: ROUTES.about, element: <AboutView /> },
  { path: ROUTES.login, element: <LoginView /> },
  { path: ROUTES.register, element: <RegisterView /> },
  { path: ROUTES.notFound, element: <NotFoundView /> },
];
