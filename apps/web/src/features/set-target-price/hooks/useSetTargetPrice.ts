import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setTargetPriceMutation } from "../lib/set-target-price-mutation";

/** Saves or clears a target price; see `setTargetPriceMutation`. */
export function useSetTargetPrice() {
  return useMutation(setTargetPriceMutation(useQueryClient()));
}
