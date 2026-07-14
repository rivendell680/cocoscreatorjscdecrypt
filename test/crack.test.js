const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const crack = require("../crack.js");

function makeTmpDir() {
	return fs.mkdtempSync(path.join(os.tmpdir(), "crack-"));
}

// Poll until predicate is true or timeout elapses (for the async fileDisplay).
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

test("getFullFileNameNoSuffix strips the extension", () => {
	assert.strictEqual(crack.getFullFileNameNoSuffix("/a/b/main.jsc"), "/a/b/main");
	assert.strictEqual(crack.getFullFileNameNoSuffix("main.js"), "main");
});

test("getFullFileNameNoSuffix keeps only up to the last dot", () => {
	assert.strictEqual(crack.getFullFileNameNoSuffix("a.b.c.jsc"), "a.b.c");
});

test("getFileMD5 returns the md5 hex digest of the file", () => {
	const dir = makeTmpDir();
	const file = path.join(dir, "sample.txt");
	const content = Buffer.from("hello cocos");
	fs.writeFileSync(file, content);

	const expected = crypto.createHash("md5").update(content).digest("hex");
	assert.strictEqual(crack.getFileMD5(file), expected);
});

test("xxteaEncode followed by xxteaDecode round-trips the file content", () => {
	const dir = makeTmpDir();
	const jsFile = path.join(dir, "code.js");
	const original = "console.log('cocos creator');\n";
	fs.writeFileSync(jsFile, original);

	crack.xxteaEncode(jsFile);
	const jscFile = path.join(dir, "code.jsc");
	assert.ok(fs.existsSync(jscFile), "encode should produce a .jsc file");

	// .jsc content must differ from the plaintext source.
	assert.notStrictEqual(fs.readFileSync(jscFile).toString(), original);

	crack.xxteaDecode(jscFile);
	const decodedFile = path.join(dir, "code.js");
	assert.ok(fs.existsSync(decodedFile), "decode should produce a .js file");
	assert.strictEqual(fs.readFileSync(decodedFile).toString(), original);
});

test("xxteaDecode returns without throwing when the file cannot be read", () => {
	const missing = path.join(makeTmpDir(), "does-not-exist.jsc");
	assert.doesNotThrow(() => crack.xxteaDecode(missing));
	assert.strictEqual(fs.existsSync(missing + ".js"), false);
});

test("xxteaDecode returns without throwing on undecryptable data", () => {
	const dir = makeTmpDir();
	const jscFile = path.join(dir, "garbage.jsc");
	// Data too short / not valid xxtea ciphertext -> decrypt returns null.
	fs.writeFileSync(jscFile, Buffer.from([1, 2, 3]));
	assert.doesNotThrow(() => crack.xxteaDecode(jscFile));
	assert.strictEqual(fs.existsSync(path.join(dir, "garbage.js")), false);
});

test("xxteaEncode returns without throwing when the file cannot be read", () => {
	const missing = path.join(makeTmpDir(), "nope.js");
	assert.doesNotThrow(() => crack.xxteaEncode(missing));
	assert.strictEqual(fs.existsSync(path.join(path.dirname(missing), "nope.jsc")), false);
});

test("fileDisplay recursively decodes .jsc files including nested dirs", async () => {
	const dir = makeTmpDir();
	const nested = path.join(dir, "sub");
	fs.mkdirSync(nested);

	// Build two .jsc files (via encode) at different depths.
	const topSrc = path.join(dir, "top.js");
	const nestedSrc = path.join(nested, "inner.js");
	fs.writeFileSync(topSrc, "var a = 1;\n");
	fs.writeFileSync(nestedSrc, "var b = 2;\n");
	crack.xxteaEncode(topSrc);
	crack.xxteaEncode(nestedSrc);
	// Remove the plaintext sources so only .jsc remain.
	fs.unlinkSync(topSrc);
	fs.unlinkSync(nestedSrc);

	crack.fileDisplay(dir, "d");

	await waitFor(
		() =>
			fs.existsSync(path.join(dir, "top.js")) &&
			fs.existsSync(path.join(nested, "inner.js")),
	);

	assert.strictEqual(fs.readFileSync(path.join(dir, "top.js")).toString(), "var a = 1;\n");
	assert.strictEqual(fs.readFileSync(path.join(nested, "inner.js")).toString(), "var b = 2;\n");
	// Original .jsc files should have been removed.
	assert.strictEqual(fs.existsSync(path.join(dir, "top.jsc")), false);
	assert.strictEqual(fs.existsSync(path.join(nested, "inner.jsc")), false);
});
