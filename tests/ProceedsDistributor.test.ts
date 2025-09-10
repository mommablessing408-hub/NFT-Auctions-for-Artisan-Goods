import { describe, it, expect, beforeEach } from "vitest";
import { uintCV, listCV, tupleCV, principalCV, stringAsciiCV } from "@stacks/transactions";
const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_NFT_ID = 101;
const ERR_INVALID_AMOUNT = 102;
const ERR_INVALID_PERCENTAGE = 103;
const ERR_PERCENTAGE_SUM_NOT_100 = 104;
const ERR_INVALID_HOLDER_LIST = 105;
const ERR_NO_ROYALTY_SPLIT = 106;
const ERR_ALREADY_PAUSED = 107;
const ERR_NOT_PAUSED = 108;
const ERR_INVALID_FEE = 109;
const ERR_TRANSFER_FAILED = 110;
const ERR_INVALID_ARTISAN = 111;
const ERR_INVALID_TIMESTAMP = 112;
const ERR_MAX_HOLDERS_EXCEEDED = 113;
const ERR_INVALID_OWNER = 114;
const ERR_INSUFFICIENT_BALANCE = 115;
const ERR_DISTRIBUTION_ALREADY_DONE = 116;
const ERR_INVALID_CURRENCY = 117;
const ERR_INVALID_STATUS = 118;
const ERR_INVALID_UPDATE_PARAM = 119;
const ERR_MAX_DISTRIBUTIONS_EXCEEDED = 120;
interface RoyaltySplit {
  artisan: string;
  nftHolders: string[];
  percentages: number[];
  currency: string;
  status: boolean;
}
interface Distribution {
  nftId: number;
  saleAmount: number;
  timestamp: number;
  distributor: string;
  recipients: { recipient: string; amount: number }[];
}
interface Result<T> {
  ok: boolean;
  value: T;
}
class ProceedsDistributorMock {
  state: {
    platformFee: number;
    owner: string;
    paused: boolean;
    nextDistributionId: number;
    maxHolders: number;
    maxDistributions: number;
    royaltySplits: Map<number, RoyaltySplit>;
    distributionHistory: Map<number, Distribution>;
    distributionsByNft: Map<number, number[]>;
  } = {
    platformFee: 100,
    owner: "ST1TEST",
    paused: false,
    nextDistributionId: 0,
    maxHolders: 100,
    maxDistributions: 10000,
    royaltySplits: new Map(),
    distributionHistory: new Map(),
    distributionsByNft: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxBalances: Map<string, number> = new Map([["ST1TEST", 1000000]]);
  stxTransfers: Array<{ amount: number; from: string; to: string }> = [];
  constructor() {
    this.reset();
  }
  reset() {
    this.state = {
      platformFee: 100,
      owner: "ST1TEST",
      paused: false,
      nextDistributionId: 0,
      maxHolders: 100,
      maxDistributions: 10000,
      royaltySplits: new Map(),
      distributionHistory: new Map(),
      distributionsByNft: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxBalances = new Map([["ST1TEST", 1000000]]);
    this.stxTransfers = [];
  }
  setRoyaltySplit(
    nftId: number,
    artisan: string,
    holders: string[],
    percentages: number[],
    currency: string
  ): Result<boolean> {
    if (nftId <= 0) return { ok: false, value: ERR_INVALID_NFT_ID };
    if (artisan === "SP000000000000000000002Q6VF78") return { ok: false, value: ERR_INVALID_ARTISAN };
    if (holders.length > this.state.maxHolders) return { ok: false, value: ERR_MAX_HOLDERS_EXCEEDED };
    if (!["STX", "USD", "BTC"].includes(currency)) return { ok: false, value: ERR_INVALID_CURRENCY };
    if (holders.length !== percentages.length) return { ok: false, value: ERR_INVALID_HOLDER_LIST };
    if (percentages.reduce((a, b) => a + b, 0) !== 10000) return { ok: false, value: ERR_PERCENTAGE_SUM_NOT_100 };
    if (percentages.some(p => p < 0 || p > 10000)) return { ok: false, value: ERR_INVALID_PERCENTAGE };
    if (this.caller !== artisan) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.royaltySplits.set(nftId, { artisan, nftHolders: holders, percentages, currency, status: true });
    return { ok: true, value: true };
  }
  distributeProceeds(nftId: number, saleAmount: number): Result<number> {
    if (this.state.paused) return { ok: false, value: ERR_ALREADY_PAUSED };
    if (saleAmount <= 0) return { ok: false, value: ERR_INVALID_AMOUNT };
    const royalty = this.state.royaltySplits.get(nftId);
    if (!royalty) return { ok: false, value: ERR_NO_ROYALTY_SPLIT };
    const platformShare = Math.floor((saleAmount * this.state.platformFee) / 10000);
    const remaining = saleAmount - platformShare;
    const shares = royalty.nftHolders.map((h, i) => Math.floor((remaining * royalty.percentages[i]) / 10000));
    if (this.tryTransfer(platformShare, this.caller, this.state.owner)) return { ok: false, value: ERR_TRANSFER_FAILED };
    for (let i = 0; i < royalty.nftHolders.length; i++) {
      if (this.tryTransfer(shares[i], this.caller, royalty.nftHolders[i])) return { ok: false, value: ERR_TRANSFER_FAILED };
    }
    const distId = this.state.nextDistributionId;
    const recipients = royalty.nftHolders.map((h, i) => ({ recipient: h, amount: shares[i] }));
    this.state.distributionHistory.set(distId, {
      nftId,
      saleAmount,
      timestamp: this.blockHeight,
      distributor: this.caller,
      recipients,
    });
    const currentDists = this.state.distributionsByNft.get(nftId) || [];
    this.state.distributionsByNft.set(nftId, [...currentDists, distId]);
    this.state.nextDistributionId++;
    return { ok: true, value: distId };
  }
  tryTransfer(amount: number, from: string, to: string): boolean {
    const fromBal = this.stxBalances.get(from) || 0;
    if (fromBal < amount) return true;
    this.stxBalances.set(from, fromBal - amount);
    const toBal = this.stxBalances.get(to) || 0;
    this.stxBalances.set(to, toBal + amount);
    this.stxTransfers.push({ amount, from, to });
    return false;
  }
  getRoyaltySplit(nftId: number): RoyaltySplit | undefined {
    return this.state.royaltySplits.get(nftId);
  }
  getDistribution(distId: number): Distribution | undefined {
    return this.state.distributionHistory.get(distId);
  }
  getDistributionsForNft(nftId: number): number[] | undefined {
    return this.state.distributionsByNft.get(nftId);
  }
  getPlatformFee(): Result<number> {
    return { ok: true, value: this.state.platformFee };
  }
  getOwner(): Result<string> {
    return { ok: true, value: this.state.owner };
  }
  isPaused(): Result<boolean> {
    return { ok: true, value: this.state.paused };
  }
  updatePlatformFee(newFee: number): Result<boolean> {
    if (this.caller !== this.state.owner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newFee > 500) return { ok: false, value: ERR_INVALID_FEE };
    this.state.platformFee = newFee;
    return { ok: true, value: true };
  }
  transferOwnership(newOwner: string): Result<boolean> {
    if (this.caller !== this.state.owner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.owner = newOwner;
    return { ok: true, value: true };
  }
  pauseContract(): Result<boolean> {
    if (this.caller !== this.state.owner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.paused) return { ok: false, value: ERR_ALREADY_PAUSED };
    this.state.paused = true;
    return { ok: true, value: true };
  }
  unpauseContract(): Result<boolean> {
    if (this.caller !== this.state.owner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!this.state.paused) return { ok: false, value: ERR_NOT_PAUSED };
    this.state.paused = false;
    return { ok: true, value: true };
  }
  setMaxHolders(newMax: number): Result<boolean> {
    if (this.caller !== this.state.owner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newMax <= 0) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    this.state.maxHolders = newMax;
    return { ok: true, value: true };
  }
}
describe("ProceedsDistributor", () => {
  let contract: ProceedsDistributorMock;
  beforeEach(() => {
    contract = new ProceedsDistributorMock();
    contract.reset();
  });
  it("sets royalty split successfully", () => {
    const result = contract.setRoyaltySplit(1, "ST1TEST", ["ST2HOLDER", "ST3HOLDER"], [5000, 5000], "STX");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const split = contract.getRoyaltySplit(1);
    expect(split?.artisan).toBe("ST1TEST");
    expect(split?.nftHolders).toEqual(["ST2HOLDER", "ST3HOLDER"]);
    expect(split?.percentages).toEqual([5000, 5000]);
    expect(split?.currency).toBe("STX");
    expect(split?.status).toBe(true);
  });
  it("rejects invalid nft id in set royalty", () => {
    const result = contract.setRoyaltySplit(0, "ST1TEST", ["ST2HOLDER"], [10000], "STX");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_NFT_ID);
  });
  it("rejects invalid artisan", () => {
    const result = contract.setRoyaltySplit(1, "SP000000000000000000002Q6VF78", ["ST2HOLDER"], [10000], "STX");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_ARTISAN);
  });
  it("rejects percentage sum not 10000", () => {
    const result = contract.setRoyaltySplit(1, "ST1TEST", ["ST2HOLDER"], [5000], "STX");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PERCENTAGE_SUM_NOT_100);
  });
  it("rejects unauthorized set royalty", () => {
    contract.caller = "ST4FAKE";
    const result = contract.setRoyaltySplit(1, "ST1TEST", ["ST2HOLDER"], [10000], "STX");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });
  it("distributes proceeds successfully", () => {
    contract.setRoyaltySplit(1, "ST1TEST", ["ST2HOLDER", "ST3HOLDER"], [5000, 5000], "STX");
    const result = contract.distributeProceeds(1, 10000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const dist = contract.getDistribution(0);
    expect(dist?.nftId).toBe(1);
    expect(dist?.saleAmount).toBe(10000);
    expect(dist?.distributor).toBe("ST1TEST");
    expect(dist?.recipients[0].amount).toBe(4950);
    expect(dist?.recipients[1].amount).toBe(4950);
    expect(contract.stxTransfers.length).toBe(3);
  });
  it("rejects distribution when paused", () => {
    contract.pauseContract();
    const result = contract.distributeProceeds(1, 10000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ALREADY_PAUSED);
  });
  it("rejects distribution with no royalty split", () => {
    const result = contract.distributeProceeds(1, 10000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NO_ROYALTY_SPLIT);
  });
  it("updates platform fee successfully", () => {
    const result = contract.updatePlatformFee(200);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.platformFee).toBe(200);
  });
  it("rejects invalid fee update", () => {
    const result = contract.updatePlatformFee(600);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_FEE);
  });
  it("transfers ownership successfully", () => {
    const result = contract.transferOwnership("ST5NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.owner).toBe("ST5NEW");
  });
  it("pauses and unpauses contract", () => {
    let result = contract.pauseContract();
    expect(result.ok).toBe(true);
    expect(contract.state.paused).toBe(true);
    result = contract.unpauseContract();
    expect(result.ok).toBe(true);
    expect(contract.state.paused).toBe(false);
  });
  it("sets max holders successfully", () => {
    const result = contract.setMaxHolders(50);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.maxHolders).toBe(50);
  });
  it("gets distributions for nft", () => {
    contract.setRoyaltySplit(1, "ST1TEST", ["ST2HOLDER"], [10000], "STX");
    contract.distributeProceeds(1, 10000);
    contract.distributeProceeds(1, 20000);
    const dists = contract.getDistributionsForNft(1);
    expect(dists).toEqual([0, 1]);
  });
});