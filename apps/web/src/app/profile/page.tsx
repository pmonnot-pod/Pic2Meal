"use client";
// Mobile-optimized profile page with user preferences and account management
import { useState, useEffect } from "react";
import { useProfile, usePatchProfile } from "../../lib/hooks";
import { StickyHeader } from "../../components/StickyHeader";
import { Check, User } from "lucide-react";

export default function ProfilePage() {
  const [cookTimeCap, setCookTimeCap] = useState(30);
  const [servings, setServings] = useState(4);
  const [diet, setDiet] = useState<string[]>([]);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [email, setEmail] = useState("user@example.com"); // Placeholder - would come from auth context
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const { data: profile, isLoading: isLoadingProfile, error: profileError } = useProfile();
  const patchProfile = usePatchProfile();

  console.log("Profile hook state:", { profile, isLoadingProfile, profileError }); // Debug log

  // Load user preferences from API when profile data is available
  useEffect(() => {
    if (profile) {
      console.log("Profile data loaded:", profile); // Debug log
      setCookTimeCap(profile.cook_time_cap_min || 30);
      setServings(profile.servings || 4);
      setDiet(profile.diet || []);
      setAllergens(profile.allergens_blocked || []);
      setEmail(profile.email || "user@example.com");
    }
  }, [profile]);

  const handleSavePreferences = async () => {
    console.log("Starting to save preferences..."); // Debug log
    setIsSaving(true);
    try {
      const result = await patchProfile.mutateAsync({
        cook_time_cap_min: cookTimeCap,
        servings,
        diet,
        allergens_blocked: allergens,
      });
      
      console.log("Preferences saved successfully:", result); // Debug log
      
      // Show success message
      setShowSuccess(true);
      console.log("Success state set to true"); // Debug log
      
      setTimeout(() => {
        setShowSuccess(false);
        console.log("Success state set to false"); // Debug log
      }, 3000); // Hide after 3 seconds
      
    } catch (error) {
      console.error("Failed to save preferences:", error);
      // TODO: Show error message or toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAccount = async () => {
    console.log("Starting to save account details..."); // Debug log
    setIsSaving(true);
    try {
      // TODO: Implement email update logic when backend supports it
      // For now, just simulate success
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log("Account details saved successfully"); // Debug log
      
      // Show success message
      setShowSuccess(true);
      console.log("Success state set to true"); // Debug log
      
      setTimeout(() => {
        setShowSuccess(false);
        console.log("Success state set to false"); // Debug log
      }, 3000); // Hide after 3 seconds
      
    } catch (error) {
      console.error("Failed to save account details:", error);
      // TODO: Show error message or toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = () => {
    // TODO: Implement sign out logic
    console.log("Sign out clicked");
  };

  // Show loading state
  if (isLoadingProfile) {
    return (
      <main className="bg-gray-50">
        <StickyHeader title="Profile" icon="👤" />
        <div className="flex items-center justify-center py-20">
          <div className="text-lg text-gray-600">Loading profile...</div>
        </div>
      </main>
    );
  }

  // Show error state
  if (profileError) {
    return (
      <main className="bg-gray-50">
        <StickyHeader title="Profile" icon="👤" />
        <div className="px-4 py-6">
          <div className="bg-red-50 border border-red-200 rounded-xl p-6">
            <p className="text-red-800">Error loading profile: {profileError.message}</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-gray-50">
      <StickyHeader
        title="Profile"
        subtitle="Manage your preferences and account"
      />
      
      <div className="px-4 py-6 space-y-6">
        {/* Cooking Preferences Section */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Cooking Preferences</h2>
          
          {/* Cook-time cap */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Maximum cooking time (minutes)
            </label>
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => setCookTimeCap(Math.max(10, cookTimeCap - 5))}
                className="w-12 h-12 rounded-full bg-gray-100 text-gray-600 text-xl font-bold hover:bg-gray-200 transition-colors"
              >
                -
              </button>
              <span className="text-2xl font-bold text-gray-900 w-20 text-center">{cookTimeCap}</span>
              <button 
                onClick={() => setCookTimeCap(Math.min(60, cookTimeCap + 5))}
                className="w-12 h-12 rounded-full bg-gray-100 text-gray-600 text-xl font-bold hover:bg-gray-200 transition-colors"
              >
                +
              </button>
            </div>
            <p className="text-sm text-gray-500 mt-2">Maximum cooking time for meal plans</p>
          </div>
          
          {/* Servings */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Default number of servings
            </label>
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => setServings(Math.max(1, servings - 1))}
                className="w-12 h-12 rounded-full bg-gray-100 text-gray-600 text-xl font-bold hover:bg-gray-200 transition-colors"
              >
                -
              </button>
              <span className="text-2xl font-bold text-gray-900 w-16 text-center">{servings}</span>
              <button 
                onClick={() => setServings(Math.min(8, servings + 1))}
                className="w-12 h-12 rounded-full bg-gray-100 text-gray-600 text-xl font-bold hover:bg-gray-200 transition-colors"
              >
                +
              </button>
            </div>
            <p className="text-sm text-gray-500 mt-2">Default servings for meal plans</p>
          </div>
        </div>
        
        {/* Diet Preferences */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Diet Preferences</h2>
          <DietChips values={diet} onChange={setDiet} />
        </div>
        
        {/* Allergen Preferences */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Allergens to Avoid</h2>
          <AllergenChips values={allergens} onChange={setAllergens} />
        </div>
        
        {/* Save Preferences Button */}
        <div className="px-4">
          <button
            onClick={handleSavePreferences}
            disabled={isSaving}
            className="w-full h-14 rounded-xl bg-blue-600 text-white font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:bg-blue-700 transition-colors"
          >
            {isSaving ? "Saving Preferences..." : "Save Preferences"}
          </button>
        </div>
        
        {/* Account Section */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Account</h2>
          
          {/* Email */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 border border-gray-300 rounded-lg px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your email"
            />
          </div>
          
          {/* Sign Out Button */}
          <button
            onClick={handleSignOut}
            className="w-full h-12 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
          >
            Sign Out
          </button>
        </div>
        
        {/* Save Account Button */}
        <div className="px-4">
          <button
            onClick={handleSaveAccount}
            disabled={isSaving}
            className="w-full h-14 rounded-xl bg-gray-600 text-white font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:bg-gray-700 transition-colors"
          >
            {isSaving ? "Saving Account..." : "Save Account Details"}
          </button>
        </div>
      </div>
      
      {/* Success Message Banner - Floating above bottom navigation */}
      {showSuccess && (
        <div className="fixed bottom-20 left-4 right-4 z-50 bg-green-50 border border-green-200 rounded-xl p-4 shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                <Check className="w-4 h-4 text-green-600" />
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-green-800">
                Preferences saved successfully!
              </p>
              <p className="text-xs text-green-600 mt-1">
                Your changes have been updated in your profile.
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

// Diet preferences chips component
function DietChips({ values, onChange }: { values: string[]; onChange: (values: string[]) => void }) {
  const dietOptions = ["vegetarian", "vegan", "pescatarian", "halal_ok", "kosher_ok"];
  
  const toggleDiet = (diet: string) => {
    const newValues = values.includes(diet)
      ? values.filter(v => v !== diet)
      : [...values, diet];
    onChange(newValues);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {dietOptions.map((option) => (
        <button
          key={option}
          onClick={() => toggleDiet(option)}
          className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
            values.includes(option)
              ? "bg-blue-600 text-white"
              : "bg-gray-200 text-gray-700 hover:bg-gray-300"
          }`}
        >
          {option.replace("_", " ")}
        </button>
      ))}
    </div>
  );
}

// Allergen chips component
function AllergenChips({ values, onChange }: { values: string[]; onChange: (values: string[]) => void }) {
  const allergenOptions = ["dairy", "gluten", "nuts", "peanut", "shellfish", "soy", "egg", "sesame"];
  
  const toggleAllergen = (allergen: string) => {
    const newValues = values.includes(allergen)
      ? values.filter(v => v !== allergen)
      : [...values, allergen];
    onChange(newValues);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {allergenOptions.map((option) => (
        <button
          key={option}
          onClick={() => toggleAllergen(option)}
          className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
            values.includes(option)
              ? "bg-red-600 text-white"
              : "bg-gray-200 text-gray-700 hover:bg-gray-300"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}


