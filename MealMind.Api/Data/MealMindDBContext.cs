using Microsoft.EntityFrameworkCore;
using MealMind.Api.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;

namespace MealMind.Api.Data
{
    public class MealMindDBContext : IdentityDbContext<ApplicationUser>
    {
        public MealMindDBContext(DbContextOptions<MealMindDBContext> options) : base(options) { }
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder); // required for Identity's own tables
            //store NutritionInfo's fields as extra columns on the Recipes table itself rather than creating a whole new table with its own foreign key
            modelBuilder.Entity<Recipe>().OwnsOne(r => r.Nutrition);
            modelBuilder.Entity<Recipe>().OwnsMany(r => r.Ingredients, i =>
            {
                i.WithOwner().HasForeignKey("RecipeId");
                i.Property<int>("Id");
                i.HasKey("Id");
            });
            modelBuilder.Entity<Recipe>()
            .Property(r => r.Steps)
            .HasConversion(
                v => System.Text.Json.JsonSerializer.Serialize(v, (System.Text.Json.JsonSerializerOptions?)null),
                v => System.Text.Json.JsonSerializer.Deserialize<List<string>>(v, (System.Text.Json.JsonSerializerOptions?)null) ?? new List<string>()
            );
            modelBuilder.Entity<WeeklyPlan>()
            .HasMany(p => p.Entries)
            .WithOne(e => e.WeeklyPlan)
            .HasForeignKey(e => e.WeeklyPlanId);

            modelBuilder.Entity<ShoppingList>()
            .HasMany(s => s.Items)
            .WithOne(i => i.ShoppingList)
            .HasForeignKey(i => i.ShoppingListId);

            modelBuilder.Entity<Recipe>()
            .Property(r => r.Allergens)
            .HasConversion(
                v => System.Text.Json.JsonSerializer.Serialize(v, (System.Text.Json.JsonSerializerOptions?)null),
                v => string.IsNullOrWhiteSpace(v)
                    ? new List<string>()
                    : System.Text.Json.JsonSerializer.Deserialize<List<string>>(v, (System.Text.Json.JsonSerializerOptions?)null) ?? new List<string>()
            );

            modelBuilder.Entity<UserSettings>()
            .Property(s => s.AvoidAllergens)
            .HasConversion(
                v => System.Text.Json.JsonSerializer.Serialize(v, (System.Text.Json.JsonSerializerOptions?)null),
                v => System.Text.Json.JsonSerializer.Deserialize<List<string>>(v, (System.Text.Json.JsonSerializerOptions?)null) ?? new List<string>()
            );
        }
        public DbSet<WeeklyPlan> WeeklyPlans => Set<WeeklyPlan>();
        public DbSet<MealPlanEntry> MealPlanEntries => Set<MealPlanEntry>();
        public DbSet<AllowedUser> AllowedUsers => Set<AllowedUser>();
        public DbSet<ShoppingList> ShoppingLists => Set<ShoppingList>();
        public DbSet<ShoppingListItem> ShoppingListItems => Set<ShoppingListItem>();
        public DbSet<Recipe> Recipes => Set<Recipe>();
        public DbSet<UserSettings> UserSettings => Set<UserSettings>();
    }
}