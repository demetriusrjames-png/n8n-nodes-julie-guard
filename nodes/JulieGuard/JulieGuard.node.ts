import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const CERTIFICATION_INFO =
	'Certification is information only in this node: $179 standard / $249 express at juliesecuritynetwork.com/report. This node does not buy certification.';
const QUARANTINE_MEANING =
	'Quarantine means uncertified until certified by Julie Security Network. Quarantine status alone is not proof of a scam, and it is separate from the technical risk verdict.';
const PAYMENT_HANDOFF =
	'Free quota used up (10 free checks per UTC day per caller). The next check costs $0.01 via x402. This node does not autopay and does not use a wallet. Pay through an x402 client or add a paid session key in the Julie Guard API credential, then run again.';

export class JulieGuard implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Julie Guard',
		name: 'julieGuard',
		icon: { light: 'file:julieGuard.svg', dark: 'file:julieGuard.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description:
			'Audit a token contract, run a honeypot check, or read quarantine status with Julie Security Network before trading, listing, or routing',
		defaults: { name: 'Julie Guard' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [{ name: 'julieGuardApi', required: false }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				default: 'auditContract',
				options: [
					{
						name: 'Audit Contract',
						value: 'auditContract',
						description:
							'Full audit: honeypot, quarantine, certification status, and technical risk verdict for a token contract',
						action: 'Audit a token contract',
					},
					{
						name: 'Honeypot Check',
						value: 'honeypotCheck',
						description:
							'Quick safety check: honeypot, quarantine, and technical risk verdict for a token contract',
						action: 'Run a honeypot check',
					},
					{
						name: 'Quarantine Status',
						value: 'quarantineStatus',
						description:
							'Read the live quarantine registry count. Quarantined means uncertified until certified, not proven scam.',
						action: 'Get quarantine status',
					},
				],
			},
			{
				displayName: 'Contract Address',
				name: 'address',
				type: 'string',
				required: true,
				default: '',
				placeholder: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
				description: 'Token contract address to check',
				displayOptions: { show: { operation: ['auditContract', 'honeypotCheck'] } },
			},
			{
				displayName: 'Chain',
				name: 'chain',
				type: 'options',
				required: true,
				default: 'base',
				description: 'Chain the contract is on',
				displayOptions: { show: { operation: ['auditContract', 'honeypotCheck'] } },
				options: [
					{ name: 'Arbitrum', value: 'arbitrum' },
					{ name: 'Base', value: 'base' },
					{ name: 'BSC', value: 'bsc' },
					{ name: 'Ethereum', value: 'ethereum' },
					{ name: 'Optimism', value: 'optimism' },
					{ name: 'Polygon', value: 'polygon' },
					{ name: 'Solana', value: 'solana' },
				],
			},
			{
				displayName: 'Notice',
				name: 'notice',
				type: 'notice',
				default:
					'10 free checks per UTC day per caller, then $0.01 per check via x402. This node never autopays and never uses a wallet or private key. On HTTP 402 it returns a payment-required item so your workflow can branch. Quarantine means uncertified until certified, separate from technical risk. Certification ($179 standard / $249 express) is information only here. Built by Julie Security Network (juliesecuritynetwork.com), the service it calls.',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		let baseUrl = 'https://juliesecuritynetwork.com';
		let apiKey = '';
		try {
			const credentials = await this.getCredentials('julieGuardApi');
			if (typeof credentials.baseUrl === 'string' && credentials.baseUrl) {
				baseUrl = credentials.baseUrl.replace(/\/+$/, '');
			}
			if (typeof credentials.apiKey === 'string') {
				apiKey = credentials.apiKey;
			}
		} catch {
			// Credential is optional: free tier needs no key.
		}

		for (let i = 0; i < items.length; i++) {
			const operation = this.getNodeParameter('operation', i) as string;
			try {
				let path: string;
				let address = '';
				let chain = '';
				if (operation === 'quarantineStatus') {
					path = '/api/quarantine/count';
				} else {
					address = (this.getNodeParameter('address', i) as string).trim();
					chain = this.getNodeParameter('chain', i) as string;
					if (!address) {
						throw new NodeOperationError(this.getNode(), 'Contract address is required', {
							itemIndex: i,
						});
					}
					const endpoint = operation === 'auditContract' ? '/api/audit' : '/api/scan';
					path = `${endpoint}?address=${encodeURIComponent(address)}&chain=${encodeURIComponent(chain)}`;
				}

				const headers: Record<string, string> = { Accept: 'application/json' };
				if (apiKey) headers['X-Session-Key'] = apiKey;

				let response: unknown;
				try {
					response = await requestJulie(this, `${baseUrl}${path}`, headers);
				} catch (error) {
					const statusCode = (error as { statusCode?: number; httpCode?: string }).statusCode;
					const httpCode = (error as { httpCode?: string }).httpCode;
					if (statusCode === 402 || httpCode === '402') {
						returnData.push({
							json: {
								paymentRequired: true,
								operation,
								address: address || undefined,
								chain: chain || undefined,
								price: '$0.01',
								paymentMethod: 'x402',
								message: PAYMENT_HANDOFF,
								quarantineMeaning: QUARANTINE_MEANING,
								certificationInfo: CERTIFICATION_INFO,
								source: 'juliesecuritynetwork.com',
							},
							pairedItem: { item: i },
						});
						continue;
					}
					throw new NodeApiError(this.getNode(), error as never, { itemIndex: i });
				}

				const body =
					response && typeof response === 'object'
						? (response as Record<string, unknown>)
						: { result: response };
				returnData.push({
					json: {
						...body,
						julieGuard: {
							operation,
							address: address || undefined,
							chain: chain || undefined,
							paymentRequired: false,
							quarantineMeaning: QUARANTINE_MEANING,
							certificationInfo: CERTIFICATION_INFO,
							source: 'juliesecuritynetwork.com',
						},
					},
					pairedItem: { item: i },
				});
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: error instanceof Error ? error.message : String(error) },
						pairedItem: { item: i },
					});
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error.message, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as never, { itemIndex: i });
			}
		}
		return [returnData];
	}
}

async function requestJulie(
	ctx: IExecuteFunctions,
	url: string,
	headers: Record<string, string>,
): Promise<unknown> {
	return await ctx.helpers.httpRequest({
		method: 'GET',
		url,
		headers,
		json: true,
		returnFullResponse: false,
	});
}
