-- CreateTable
CREATE TABLE "public"."cryptocurrencies" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cryptocurrencies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."crypto_snapshots" (
    "id" TEXT NOT NULL,
    "crypto_id" TEXT NOT NULL,
    "price" DECIMAL(20,8) NOT NULL,
    "change_24h" DECIMAL(10,4) NOT NULL,
    "market_cap" BIGINT NOT NULL,
    "volume_24h" BIGINT NOT NULL,
    "rank" INTEGER NOT NULL,
    "scraped_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crypto_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."watchlists" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "crypto_id" TEXT NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watchlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."alerts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "crypto_id" TEXT NOT NULL,
    "condition_type" TEXT NOT NULL,
    "threshold_value" DECIMAL(20,8) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "triggered_at" TIMESTAMP(3),

    CONSTRAINT "alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cryptocurrencies_symbol_key" ON "public"."cryptocurrencies"("symbol");

-- CreateIndex
CREATE INDEX "crypto_snapshots_crypto_id_idx" ON "public"."crypto_snapshots"("crypto_id");

-- CreateIndex
CREATE INDEX "crypto_snapshots_scraped_at_idx" ON "public"."crypto_snapshots"("scraped_at");

-- CreateIndex
CREATE INDEX "crypto_snapshots_rank_idx" ON "public"."crypto_snapshots"("rank");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "public"."users"("username");

-- CreateIndex
CREATE INDEX "watchlists_user_id_idx" ON "public"."watchlists"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "watchlists_user_id_crypto_id_key" ON "public"."watchlists"("user_id", "crypto_id");

-- CreateIndex
CREATE INDEX "alerts_user_id_idx" ON "public"."alerts"("user_id");

-- CreateIndex
CREATE INDEX "alerts_crypto_id_idx" ON "public"."alerts"("crypto_id");

-- CreateIndex
CREATE INDEX "alerts_is_active_idx" ON "public"."alerts"("is_active");

-- AddForeignKey
ALTER TABLE "public"."crypto_snapshots" ADD CONSTRAINT "crypto_snapshots_crypto_id_fkey" FOREIGN KEY ("crypto_id") REFERENCES "public"."cryptocurrencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."watchlists" ADD CONSTRAINT "watchlists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."watchlists" ADD CONSTRAINT "watchlists_crypto_id_fkey" FOREIGN KEY ("crypto_id") REFERENCES "public"."cryptocurrencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."alerts" ADD CONSTRAINT "alerts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."alerts" ADD CONSTRAINT "alerts_crypto_id_fkey" FOREIGN KEY ("crypto_id") REFERENCES "public"."cryptocurrencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
