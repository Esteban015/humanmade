// @ts-nocheck (codigo generado por @stellar/stellar-sdk generate; no editar)
import {Address} from '@stellar/stellar-sdk';

    /**
 * Struct: Work
 */
export interface Work {
  active: boolean;
  consent_ai_training_allowed: boolean;
  consent_declared_at: bigint | null;
  content_hash: Uint8Array;
  created_at: bigint;
  current_version: number;
  description: string;
  id: bigint;
  owner: string;
  owner_seq: number;
  title: string;
}

/**
 * Error Enum: Error
 */
export const Error = {
  1 : { message: "WorkNotFound" },
  2 : { message: "LicenseNotFound" },
  3 : { message: "DuplicateContent" },
  4 : { message: "InvalidPrice" },
  5 : { message: "ConsentRequired" },
  6 : { message: "NotOwner" },
  7 : { message: "NotPublished" },
  8 : { message: "WorkInactive" },
  9 : { message: "SelfPurchase" },
  10 : { message: "VersionMismatch" },
  11 : { message: "PriceMismatch" },
  12 : { message: "TermsHashMismatch" },
  13 : { message: "AlreadyLicensed" },
  14 : { message: "InvalidInput" },
  15 : { message: "TooManyVersions" },
  16 : { message: "VersionNotFound" },
  17 : { message: "StaleVersion" }
}

/**
 * Struct: License
 */
export interface License {
  ai_training_allowed: boolean;
  buyer: string;
  buyer_seq: number;
  consent_declared_at: bigint;
  id: bigint;
  ledger: number;
  owner: string;
  price_paid: bigint;
  purchased_at: bigint;
  terms_hash: Uint8Array;
  terms_version: number;
  work_id: bigint;
  work_seq: number;
}

/**
 * Struct: Listing
 */
export interface Listing {
  terms: TermsVersion;
  work: Work;
}

/**
 * Struct: TermsVersion
 */
export interface TermsVersion {
  ai_training_allowed: boolean;
  consent_declared_at: bigint;
  price: bigint;
  published_at: bigint;
  terms_hash: Uint8Array;
  terms_uri: string;
  version: number;
  work_id: bigint;
}

/**
 * Event: TermsPublished
 */
export interface TermsPublishedEvent {
  name: "TermsPublished";
  data: {
    work_id: bigint;
    version?: number;
    terms_hash?: Uint8Array;
    price?: bigint;
  };
}

/**
 * Event: WorkRegistered
 */
export interface WorkRegisteredEvent {
  name: "WorkRegistered";
  data: {
    owner: string;
    work_id: bigint;
    content_hash?: Uint8Array;
  };
}

/**
 * Event: ConsentDeclared
 */
export interface ConsentDeclaredEvent {
  name: "ConsentDeclared";
  data: {
    work_id: bigint;
    owner: string;
    ai_training_allowed?: boolean;
  };
}

/**
 * Event: LicensePurchased
 */
export interface LicensePurchasedEvent {
  name: "LicensePurchased";
  data: {
    work_id: bigint;
    buyer: string;
    license_id?: bigint;
    owner?: string;
    terms_version?: number;
    terms_hash?: Uint8Array;
    price_paid?: bigint;
  };
}
    export type ContractEvent = TermsPublishedEvent | WorkRegisteredEvent | ConsentDeclaredEvent | LicensePurchasedEvent;
    