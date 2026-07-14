const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const pako = require("pako");
const xxtea = require("xxtea-node");

const decode = require("../decode.js");

// Must match the KEY constant used inside decode.js.
const KEY = "xxxxxxxx-xxxx-xx";

function makeTmpDir() {
	return fs.mkdtempSync(path.join(os.tmpdir(), "decode-"));
}

// decode.js compresses with zlib (pako.inflate on read), so produce ciphertext
// the same way: deflate -> xxtea encrypt.
function makeJsc(filePath, plaintext) {
	const deflated = pako.deflate(Buffer.from(plaintext), { level: 6 });
	const encrypted = xxtea.encrypt(deflated, xxtea.toBytes(KEY));
	fs.writeFileSync(filePath, Buffer.from(encrypted));
}

function waitFor(predicate, timeoutMs = 3000, intervalMs = 25) {
	return new Promise((resolve, reject) => {
		const start = Date.now();
		const tick = () => {
			let ok = false;
			try {
				ok = predicate();
			} catch (e) {
				ok = false;
			}
			if (ok) return resolve();
			if (Date.now() - start > timeoutMs) {
				return reject(new Error("waitFor timed out"));
			}
			setTimeout(tick, intervalMs);
		};
		tick();
	});
}

test("xxteaDecode writes a decrypted .js sibling for a valid .jsc", async () => {
	const dir = makeTmpDir();
	const jsc = path.join(dir, "asset.jsc");
	const plaintext = "window.__cocos = true;\n";
	makeJsc(jsc, plaintext);

	decode.xxteaDecode(jsc);

	const out = jsc + ".js";
	await waitFor(() => fs.existsSync(out));
	assert.strictEqual(fs.readFileSync(out).toString(), plaintext);
});

test("xxteaDecode does not throw when the file is missing", () => {
	const missing = path.join(makeTmpDir(), "missing.jsc");
	assert.doesNotThrow(() => decode.xxteaDecode(missing));
});

test("fileDisplay recursively decodes .jsc files in nested directories", async () => {
	const dir = makeTmpDir();
	const nested = path.join(dir, "deep");
	fs.mkdirSync(nested);

	makeJsc(path.join(dir, "a.jsc"), "var a = 1;\n");
	makeJsc(path.join(nested, "b.jsc"), "var b = 2;\n");

	decode.fileDisplay(dir);

	await waitFor(
		() =>
			fs.existsSync(path.join(dir, "a.jsc.js")) &&
			fs.existsSync(path.join(nested, "b.jsc.js")),
	);

	assert.strictEqual(fs.readFileSync(path.join(dir, "a.jsc.js")).toString(), "var a = 1;\n");
	assert.strictEqual(fs.readFileSync(path.join(nested, "b.jsc.js")).toString(), "var b = 2;\n");
});
