using System.ComponentModel.DataAnnotations;

namespace MealMind.Api.Models
{
    public class Recipe
    {
        public int Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public NutritionInfo? Nutrition { get; set; }
        public List<string> Steps { get; set; } = [];
        public int Portions { get; set; }
        public List<Ingredient> Ingredients { get; set; } = [];
        public string UserId { get; set; } = string.Empty;
        public int? CookingTimeMinutes { get; set; }
        public bool IsVegetarian { get; set; }
        public bool IsVegan { get; set; }
        public List<string> Allergens { get; set; } = [];
    }
}