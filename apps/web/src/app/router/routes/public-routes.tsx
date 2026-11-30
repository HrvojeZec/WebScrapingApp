import type { RouteObject } from "react-router";
import { ROUTES } from "@/shared/constants/routes";
import { AboutView } from "@/views/about/AboutView";
import { HomeView } from "@/views/home/HomeView";
import { NotFoundView } from "@/views/not-found/NotFoundView";
import { ProductView } from "@/views/product/ProductView";
import { SearchView } from "@/views/search/SearchView";

export const publicRoutes: RouteObject[] = [
  { path: ROUTES.home, element: <HomeView /> },
  { path: ROUTES.search, element: <SearchView /> },
  { path: ROUTES.productPattern, element: <ProductView /> },
  { path: ROUTES.about, element: <AboutView /> },
  { path: ROUTES.notFound, element: <NotFoundView /> },
];
