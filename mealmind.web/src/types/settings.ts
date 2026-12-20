export interface UserSettings {
  defaultPortions: number;
  shoppingDay: string | null;
  prepDay: string | null;
  avoidVegetarianOnly: boolean;
  avoidVeganOnly: boolean;
  avoidAllergens: string[];
}
