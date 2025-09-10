# 🛍️ NFT Auctions for Artisan Goods

Welcome to a revolutionary Web3 platform that empowers artisans by providing upfront capital through NFT auctions! This project addresses the real-world problem of artisans struggling with cash flow and initial funding for creating handmade goods. By minting NFTs representing their artisan products (e.g., crafts, jewelry, or custom art), artisans can auction them on the Stacks blockchain to raise funds upfront. Once the physical or digital goods are sold in the real world, sales proceeds (tokenized via oracles or direct deposits) are automatically distributed to NFT holders, platform fees, and the artisan—ensuring fair revenue sharing and incentives for investors.

## ✨ Features
🔨 Mint NFTs for artisan goods with metadata (e.g., description, images, provenance)
💰 Auction NFTs to secure upfront capital for production
📈 Automated distribution of sales proceeds to NFT holders as royalties or dividends
✅ Oracle integration for verifying real-world sales (e.g., via trusted proofs)
🚀 Modular smart contracts for scalability and security
📊 Governance for community-driven updates, like fee adjustments
🔒 Secure escrow for funds during auctions and distributions
🌍 Supports both physical and digital artisan goods, bridging Web3 with real-world craftsmanship

## 🛠 How It Works
**For Artisans**
- Mint an NFT representing your artisan good using the NFTMinter contract (include title, description, and hash of product details).
- Initiate an auction via the AuctionManager contract, setting reserve price, duration, and royalty percentages.
- Receive upfront capital from winning bidders immediately after auction close—funds are escrowed and released to you.
- When you sell the actual good (physical or digital), report the sale via oracle (or deposit proceeds directly), triggering auto-distribution through the ProceedsDistributor contract.

**For Investors/Buyers**
- Browse and bid on NFT auctions using the Marketplace contract.
- Win the auction and own the NFT, which entitles you to a share of future sales proceeds.
- Verify ownership and proceeds history via the OwnershipVerifier contract.
- Receive automatic payouts when sales are confirmed, handled by the PaymentSplitter contract.

**Real-World Problem Solved**: Artisans often face barriers to scaling due to lack of initial capital. This platform democratizes funding by turning future sales potential into immediate liquidity via NFTs, while ensuring transparent and automated revenue sharing to build trust with investors.

## 📜 Smart Contracts Overview
This project is built with Clarity on the Stacks blockchain and consists of 8 modular smart contracts for robustness and maintainability:

1. **NFTMinter.clar**: Handles minting of non-fungible tokens (NFTs) for artisan goods, storing metadata like title, description, and product hash.
2. **AuctionManager.clar**: Manages auction creation, bidding, and closure, including time-based endings and highest-bid tracking.
3. **EscrowVault.clar**: Securely holds funds during auctions and releases them to winners or artisans upon conditions met.
4. **ProceedsDistributor.clar**: Automates the distribution of tokenized sales proceeds based on predefined royalty splits.
5. **PaymentSplitter.clar**: Splits payments (e.g., proceeds or fees) among multiple recipients, like artisans, investors, and the platform.
6. **OwnershipVerifier.clar**: Provides functions to verify NFT ownership and query historical data for transparency.
7. **OracleIntegrator.clar**: Interfaces with external oracles to input real-world sales data (e.g., proof of sale) for triggering distributions.
8. **GovernanceDAO.clar**: Enables token holders to vote on platform parameters, such as fee rates or upgrade proposals.

These contracts interact seamlessly: For example, AuctionManager calls EscrowVault for fund handling and ProceedsDistributor for post-sale automation. Deploy them in sequence starting with NFTMinter, and use Clarity's traits for composability.

Get started by cloning the repo, deploying the contracts on Stacks testnet, and integrating a frontend for user interactions! 🚀