using Microsoft.EntityFrameworkCore;
using MealMind.Api.Data;
using MealMind.Api.Models;

namespace MealMind.Api.Services;

public interface ISettingsService
{
    Task<UserSettings> GetOrCreateMineAsync(string userId);
    Task<UserSettings> UpdateAsync(string userId, UserSettings updated);
}

public class SettingsService : ISettingsService
{
    private readonly MealMindDBContext _context;
    public SettingsService(MealMindDBContext context) => _context = context;

    public async Task<UserSettings> GetOrCreateMineAsync(string userId)
    {
        var settings = await _context.UserSettings.FirstOrDefaultAsync(s => s.UserId == userId);
        if (settings is null)
        {
            settings = new UserSettings { UserId = userId };
            _context.UserSettings.Add(settings);
            await _context.SaveChangesAsync();
        }
        return settings;
    }

    public async Task<UserSettings> UpdateAsync(string userId, UserSettings updated)
    {
        var settings = await GetOrCreateMineAsync(userId);
        settings.DefaultPortions = updated.DefaultPortions;
        settings.ShoppingDay = updated.ShoppingDay;
        settings.PrepDay = updated.PrepDay;
        settings.AvoidVegetarianOnly = updated.AvoidVegetarianOnly;
        settings.AvoidVeganOnly = updated.AvoidVeganOnly;
        settings.AvoidAllergens = updated.AvoidAllergens;
        await _context.SaveChangesAsync();
        return settings;
    }
}