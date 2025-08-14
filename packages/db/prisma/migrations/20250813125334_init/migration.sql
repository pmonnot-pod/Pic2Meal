-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastLoginAt" DATETIME,
    "cookTimeCapMin" INTEGER NOT NULL DEFAULT 30,
    "servings" INTEGER NOT NULL DEFAULT 4,
    "diet" TEXT NOT NULL DEFAULT '[]',
    "allergensBlocked" TEXT NOT NULL DEFAULT '[]'
);

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "weekStart" DATETIME,
    "constraints" TEXT NOT NULL,
    "staples" TEXT NOT NULL,
    "inventoryUsed" TEXT NOT NULL,
    "planJson" TEXT NOT NULL,
    "mealsCount" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archivedAt" DATETIME,
    CONSTRAINT "Project_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlanMeal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "heroKey" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "prepMinutes" INTEGER NOT NULL,
    "cookMinutes" INTEGER NOT NULL,
    "totalMinutes" INTEGER NOT NULL,
    "servings" INTEGER NOT NULL,
    "kcal" INTEGER NOT NULL,
    "proteinG" INTEGER NOT NULL,
    "carbsG" INTEGER NOT NULL,
    "fatG" INTEGER NOT NULL,
    "rationale" TEXT,
    "steps" TEXT NOT NULL,
    "allergens" TEXT NOT NULL,
    "dietFlags" TEXT NOT NULL,
    "rawMealJson" TEXT NOT NULL,
    CONSTRAINT "PlanMeal_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MealIngredient" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "planMealId" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "amount" DECIMAL NOT NULL,
    "unit" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    CONSTRAINT "MealIngredient_planMealId_fkey" FOREIGN KEY ("planMealId") REFERENCES "PlanMeal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InventoryItemDetected" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "form" TEXT,
    "confidence" DECIMAL NOT NULL,
    "sourceCategory" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InventoryItemDetected_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
