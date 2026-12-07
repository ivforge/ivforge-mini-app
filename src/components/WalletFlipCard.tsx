import { useEffect, useState } from "react";
import {
  getWalletAsset,
  getWalletBalances,
  getWalletHistory,
  type WalletAssetCode,
  type WalletBalance,
  type WalletHistoryCursor,
  type WalletTransaction,
} from "../walletApi";

export interface WalletCardUser {
  first_name: string;
  last_name: string | null;
  username: string | null;
  member_number: string;
}

interface Asset {
  id: string;
  title: string;
  titleEn?: string;
  subtitle?: string;
  subtitleEn?: string;
}


// ======================================================
// 1. ОСНОВНЫЕ БАЛАНСЫ — RU / EN
// ======================================================

const MAIN_ASSETS: Asset[] = [
  {
    id: "IVF",
    title: "IVF",
    subtitle: "Мемкоин",
    subtitleEn: "Memecoin"
  },
  {
    id: "RUB",
    title: "RUB",
    subtitle: "Рубли",
    subtitleEn: "Rubles"
  },
  {
    id: "USD",
    title: "USD",
    subtitle: "Доллары",
    subtitleEn: "Dollars"
  },
  {
    id: "EUR",
    title: "EUR",
    subtitle: "Евро",
    subtitleEn: "Euro"
  },
  {
    id: "BONUS",
    title: "БОНУСЫ",
    titleEn: "BONUSES",
    subtitle: "Бонусы",
    subtitleEn: "Bonuses"
  }
];


// ======================================================
// 2. КРИПТОВАЛЮТЫ
// ======================================================

const CRYPTO_ASSETS: Asset[] = [
  { id: "USDT", title: "USDT" },
  { id: "GRAMM", title: "GRAMM" },
  { id: "BTC", title: "BTC" },
  { id: "SOL", title: "SOL" },
  { id: "ETH", title: "ETH" }
];


// ======================================================
// 3. ИКОНКИ АКТИВОВ
// ======================================================

function AssetIcon({
  id,
  size = 27
}: {
  id: string;
  size?: number;
}) {

  const common = {
    width: size,
    height: size,
    viewBox: "0 0 40 40",
    xmlns: "http://www.w3.org/2000/svg",
