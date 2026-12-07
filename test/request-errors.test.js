'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

const { SportradarBasketballV2Api } = require('../src/api/basketball-v2/sportradar.api');
const { SportradarVolleyballV2Api } = require('../src/api/voleyball-v2/sportradar.api');
const { SportradarIceHockeyV2GlobalApi } = require('../src/api/ice-hockey-global-v2/sportradar.api');

let server;
let baseUrl;
const unhandled = [];
const onUnhandled = (reason) => unhandled.push(reason);

before(async () => {
	process.on('unhandledRejection', onUnhandled);
	server = http.createServer((req, res) => {
		res.statusCode = 404;
		res.end('{}');
	});
	await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
	baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
	process.off('unhandledRejection', onUnhandled);
	server.close();
});

for (const Api of [SportradarBasketballV2Api, SportradarVolleyballV2Api, SportradarIceHockeyV2GlobalApi]) {
	test(`${Api.name} rejects on a failed request instead of resolving undefined`, async () => {
		const api = new Api({ apiKey: 'test-api-key', accessLevel: 'production', locale: 'en' });
		api.client.defaults.baseURL = baseUrl;
		unhandled.length = 0;

		await assert.rejects(api.getSeasonInfo({ urn_season: 'sr:season:1' }), (err) => {
			assert.strictEqual(err.response.status, 404);
			assert.ok(!err.config.headers['x-api-key'].includes('test-api-key'), 'api key must be masked');
			return true;
		});

		await new Promise((resolve) => setImmediate(resolve));
		assert.strictEqual(unhandled.length, 0, 'no unhandled rejection may escape');
	});
}
