// @ts-nocheck (codigo generado por @stellar/stellar-sdk generate; no editar)
import {Work, Error, TermsVersion, License, Listing, ContractEvent} from './types.js';
import {Result, Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address, xdr} from '@stellar/stellar-sdk';

export interface Client {
  admin(options?: MethodOptions): Promise<AssembledTransaction<string | null>>;
  get_work(args: { work_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<Work, Error>>>;
  purchase(args: { buyer: string | Address; work_id: bigint; terms_version: number; expected_price: bigint; expected_terms_hash: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<Result<bigint, Error>>>;
  bump_work(args: { work_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  get_terms(args: { work_id: bigint; version: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<TermsVersion, Error>>>;
  work_count(options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  get_license(args: { license_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<License, Error>>>;
  get_listing(args: { work_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<Listing, Error>>>;
  bump_license(args: { license_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  find_license(args: { work_id: bigint; buyer: string | Address; version: number }, options?: MethodOptions): Promise<AssembledTransaction<bigint | null>>;
  bump_instance(options?: MethodOptions): Promise<AssembledTransaction<void>>;
  list_listings(args: { start: bigint; limit: number }, options?: MethodOptions): Promise<AssembledTransaction<Array<Listing>>>;
  payment_token(options?: MethodOptions): Promise<AssembledTransaction<string>>;
  publish_terms(args: { owner: string | Address; work_id: bigint; expected_version: number; terms_hash: Uint8Array; price: bigint; terms_uri: string }, options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  register_work(args: { owner: string | Address; content_hash: Uint8Array; title: string; description: string }, options?: MethodOptions): Promise<AssembledTransaction<Result<bigint, Error>>>;
  works_of_owner(args: { owner: string | Address; start: number; limit: number }, options?: MethodOptions): Promise<AssembledTransaction<Array<bigint>>>;
  declare_consent(args: { owner: string | Address; work_id: bigint; rights_declared: boolean; ai_training_allowed: boolean }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  licenses_of_work(args: { work_id: bigint; start: number; limit: number }, options?: MethodOptions): Promise<AssembledTransaction<Array<bigint>>>;
  owner_work_count(args: { owner: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<number>>;
  interface_version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  licenses_of_buyer(args: { buyer: string | Address; start: number; limit: number }, options?: MethodOptions): Promise<AssembledTransaction<Array<bigint>>>;
  work_license_count(args: { work_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<number>>;
  buyer_license_count(args: { buyer: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<number>>;
}

export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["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", "AAAAAAAAAAAAAAAFYWRtaW4AAAAAAAAAAAAAAQAAA+gAAAAT", "AAAAAAAAAAAAAAAIZ2V0X3dvcmsAAAABAAAAAAAAAAd3b3JrX2lkAAAAAAYAAAABAAAD6QAAB9AAAAAEV29yawAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAAAAAAAIcHVyY2hhc2UAAAAFAAAAAAAAAAVidXllcgAAAAAAABMAAAAAAAAAB3dvcmtfaWQAAAAABgAAAAAAAAANdGVybXNfdmVyc2lvbgAAAAAAAAQAAAAAAAAADmV4cGVjdGVkX3ByaWNlAAAAAAALAAAAAAAAABNleHBlY3RlZF90ZXJtc19oYXNoAAAAA+4AAAAgAAAAAQAAA+kAAAAGAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAJYnVtcF93b3JrAAAAAAAAAQAAAAAAAAAHd29ya19pZAAAAAAGAAAAAQAAA+kAAAACAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAJZ2V0X3Rlcm1zAAAAAAAAAgAAAAAAAAAHd29ya19pZAAAAAAGAAAAAAAAAAd2ZXJzaW9uAAAAAAQAAAABAAAD6QAAB9AAAAAMVGVybXNWZXJzaW9uAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAKd29ya19jb3VudAAAAAAAAAAAAAEAAAAG", "AAAAAAAAAAAAAAALZ2V0X2xpY2Vuc2UAAAAAAQAAAAAAAAAKbGljZW5zZV9pZAAAAAAABgAAAAEAAAPpAAAH0AAAAAdMaWNlbnNlAAAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAAAAAAALZ2V0X2xpc3RpbmcAAAAAAQAAAAAAAAAHd29ya19pZAAAAAAGAAAAAQAAA+kAAAfQAAAAB0xpc3RpbmcAAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAMYnVtcF9saWNlbnNlAAAAAQAAAAAAAAAKbGljZW5zZV9pZAAAAAAABgAAAAEAAAPpAAAAAgAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAAAAAAAMZmluZF9saWNlbnNlAAAAAwAAAAAAAAAHd29ya19pZAAAAAAGAAAAAAAAAAVidXllcgAAAAAAABMAAAAAAAAAB3ZlcnNpb24AAAAABAAAAAEAAAPoAAAABg==", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAIAAAAAAAAABWFkbWluAAAAAAAD6AAAABMAAAAAAAAADXBheW1lbnRfdG9rZW4AAAAAAAATAAAAAA==", "AAAAAAAAAAAAAAANYnVtcF9pbnN0YW5jZQAAAAAAAAAAAAAA", "AAAAAAAAAAAAAAANbGlzdF9saXN0aW5ncwAAAAAAAAIAAAAAAAAABXN0YXJ0AAAAAAAABgAAAAAAAAAFbGltaXQAAAAAAAAEAAAAAQAAA+oAAAfQAAAAB0xpc3RpbmcA", "AAAAAAAAAAAAAAANcGF5bWVudF90b2tlbgAAAAAAAAAAAAABAAAAEw==", "AAAAAAAAAAAAAAANcHVibGlzaF90ZXJtcwAAAAAAAAYAAAAAAAAABW93bmVyAAAAAAAAEwAAAAAAAAAHd29ya19pZAAAAAAGAAAAAAAAABBleHBlY3RlZF92ZXJzaW9uAAAABAAAAAAAAAAKdGVybXNfaGFzaAAAAAAD7gAAACAAAAAAAAAABXByaWNlAAAAAAAACwAAAAAAAAAJdGVybXNfdXJpAAAAAAAAEAAAAAEAAAPpAAAABAAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAAAAAAANcmVnaXN0ZXJfd29yawAAAAAAAAQAAAAAAAAABW93bmVyAAAAAAAAEwAAAAAAAAAMY29udGVudF9oYXNoAAAD7gAAACAAAAAAAAAABXRpdGxlAAAAAAAAEAAAAAAAAAALZGVzY3JpcHRpb24AAAAAEAAAAAEAAAPpAAAABgAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAAAAAAAOd29ya3Nfb2Zfb3duZXIAAAAAAAMAAAAAAAAABW93bmVyAAAAAAAAEwAAAAAAAAAFc3RhcnQAAAAAAAAEAAAAAAAAAAVsaW1pdAAAAAAAAAQAAAABAAAD6gAAAAY=", "AAAAAAAAAAAAAAAPZGVjbGFyZV9jb25zZW50AAAAAAQAAAAAAAAABW93bmVyAAAAAAAAEwAAAAAAAAAHd29ya19pZAAAAAAGAAAAAAAAAA9yaWdodHNfZGVjbGFyZWQAAAAAAQAAAAAAAAATYWlfdHJhaW5pbmdfYWxsb3dlZAAAAAABAAAAAQAAA+kAAAACAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAQbGljZW5zZXNfb2Zfd29yawAAAAMAAAAAAAAAB3dvcmtfaWQAAAAABgAAAAAAAAAFc3RhcnQAAAAAAAAEAAAAAAAAAAVsaW1pdAAAAAAAAAQAAAABAAAD6gAAAAY=", "AAAAAAAAAAAAAAAQb3duZXJfd29ya19jb3VudAAAAAEAAAAAAAAABW93bmVyAAAAAAAAEwAAAAEAAAAE", "AAAAAAAAAAAAAAARaW50ZXJmYWNlX3ZlcnNpb24AAAAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAAAAAAARbGljZW5zZXNfb2ZfYnV5ZXIAAAAAAAADAAAAAAAAAAVidXllcgAAAAAAABMAAAAAAAAABXN0YXJ0AAAAAAAABAAAAAAAAAAFbGltaXQAAAAAAAAEAAAAAQAAA+oAAAAG", "AAAAAAAAAAAAAAASd29ya19saWNlbnNlX2NvdW50AAAAAAABAAAAAAAAAAd3b3JrX2lkAAAAAAYAAAABAAAABA==", "AAAAAAAAAAAAAAATYnV5ZXJfbGljZW5zZV9jb3VudAAAAAABAAAAAAAAAAVidXllcgAAAAAAABMAAAABAAAABA=="]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address | null; payment_token: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    admin : this.txFromJson<string | null>,  get_work : this.txFromJson<Result<Work, Error>>,  purchase : this.txFromJson<Result<bigint, Error>>,  bump_work : this.txFromJson<Result<null, Error>>,  get_terms : this.txFromJson<Result<TermsVersion, Error>>,  work_count : this.txFromJson<bigint>,  get_license : this.txFromJson<Result<License, Error>>,  get_listing : this.txFromJson<Result<Listing, Error>>,  bump_license : this.txFromJson<Result<null, Error>>,  find_license : this.txFromJson<bigint | null>,  bump_instance : this.txFromJson<void>,  list_listings : this.txFromJson<Array<Listing>>,  payment_token : this.txFromJson<string>,  publish_terms : this.txFromJson<Result<number, Error>>,  register_work : this.txFromJson<Result<bigint, Error>>,  works_of_owner : this.txFromJson<Array<bigint>>,  declare_consent : this.txFromJson<Result<null, Error>>,  licenses_of_work : this.txFromJson<Array<bigint>>,  owner_work_count : this.txFromJson<number>,  interface_version : this.txFromJson<number>,  licenses_of_buyer : this.txFromJson<Array<bigint>>,  work_license_count : this.txFromJson<number>,  buyer_license_count : this.txFromJson<number>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

  /**
   * Parse a raw contract event (topics + data) into a typed {@link ContractEvent}.
   */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): ContractEvent | undefined {
    return this.spec.parseEvent(topics, data) as ContractEvent | undefined;
  }
  /**
   * Build a topics filter row for the "TermsPublished" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  termsPublishedEventFilter(topicValues?: { work_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("TermsPublished", topicValues);
  }
  /**
   * Build a topics filter row for the "WorkRegistered" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  workRegisteredEventFilter(topicValues?: { owner?: string | Address; work_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("WorkRegistered", topicValues);
  }
  /**
   * Build a topics filter row for the "ConsentDeclared" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  consentDeclaredEventFilter(topicValues?: { work_id?: bigint; owner?: string | Address }): string[] {
    return this.spec.eventTopicFilter("ConsentDeclared", topicValues);
  }
  /**
   * Build a topics filter row for the "LicensePurchased" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  licensePurchasedEventFilter(topicValues?: { work_id?: bigint; buyer?: string | Address }): string[] {
    return this.spec.eventTopicFilter("LicensePurchased", topicValues);
  }
}