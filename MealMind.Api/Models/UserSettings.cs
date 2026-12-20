namespace MealMind.Api.Models;

public class UserSettings
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public int DefaultPortions { get; set; } = 4;
    public DayOfWeek? ShoppingDay { get; set; }
    public DayOfWeek? PrepDay { get; set; }
    public bool AvoidVegetarianOnly { get; set; }
    public bool AvoidVeganOnly { get; set; }
    public List<string> AvoidAllergens { get; set; } = new();
}