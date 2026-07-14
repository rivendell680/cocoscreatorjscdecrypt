var fs = require("fs");
var path = require("path");
var pako = require("pako");
var xxtea = require("xxtea-node");

//不带后缀的全路径名
function stripSuffix(fullFileName) {
    return fullFileName.substring(0, fullFileName.lastIndexOf("."));
}

function xxteaDecrypt(data, key) {
    return xxtea.decrypt(data, xxtea.toBytes(key));
}

function xxteaEncrypt(data, key) {
    return xxtea.encrypt(data, xxtea.toBytes(key));
}

//递归遍历目录，对每个文件回调 onFile(绝对路径)
function walkDir(filePath, onFile) {
    fs.readdir(filePath, function (err, files) {
        if (err) {
            console.warn(err);
            return;
        }
        files.forEach(function (filename) {
            var filedir = path.join(filePath, filename);
            fs.stat(filedir, function (eror, stats) {
                if (eror) {
                    console.warn('获取文件stats失败');
                    return;
                }
                if (stats.isFile()) {
                    onFile(filedir);
                }
                if (stats.isDirectory()) {
                    walkDir(filedir, onFile);
                }
            });
        });
    });
}

module.exports = {
    fs: fs,
    path: path,
    pako: pako,
    xxtea: xxtea,
    stripSuffix: stripSuffix,
    xxteaDecrypt: xxteaDecrypt,
    xxteaEncrypt: xxteaEncrypt,
    walkDir: walkDir,
};
