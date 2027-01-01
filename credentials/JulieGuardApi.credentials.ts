import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';

export class JulieGuardApi implements ICredentialType {
	name = 'julieGuardApi';
	displayName = 'Julie Guard API';
	icon = { light: 'file:julieGuard.svg', dark: 'file:julieGuard.dark.svg' } as const;
	documentationUrl = 'https://juliesecuritynetwork.com';
	properties: INodeProperties[] = [
		{
			displayName: 'API Key (Session Key)',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			description:
				'Optional X-Session-Key from a paid Julie pass, for checks beyond the 10 free checks per day. This is not a wallet key. Leave empty to use the free tier. The node never holds a private key and never autopays.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://juliesecuritynetwork.com',
			description: 'Julie Security Network API base URL',
		},
	];
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-Session-Key': '={{$credentials.apiKey}}',
			},
		},
	};
	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/api/quarantine/count',
			method: 'GET',
		},
	};
}
