/*
r.......Cocos Ga
me..............
af5a0ac6-6c9d-47
........jsb-adap
ter/jsb-builtin.
js......main.js.
*/

var fs = require("fs");
var path = require("path")
var pako = require("pako")
var xxtea = require("xxtea-node");

var FILEPATH = path.resolve('./../cn.isir.jz2/');
var KEY = "18237418234-f3a3-4b"  //cocoscreator 的 工程加密key
var UNZIP = true              //是否启用压缩

//不带后缀的全路径名
function getFullFileNameNoSuffix(fullFileName){
	var fullFileNameNoSuffix = fullFileName.substring(0,fullFileName.lastIndexOf("."));
	return fullFileNameNoSuffix
}

function errorMessage(error){
	return error instanceof Error ? error.message : String(error)
}

function xxteaDecode(filename){
	var data;
	try{
		data = fs.readFileSync(filename)
	}catch(error){
		throw new Error("读取文件失败 " + filename + ": " + errorMessage(error))
	}

	var res;
	try{
		res = xxtea.decrypt(data,xxtea.toBytes(KEY))
	}catch(error){
		throw new Error("解密失败 " + filename + ": " + errorMessage(error))
	}
	if(res == null){
		throw new Error("解密失败 " + filename + ": xxtea.decrypt 返回空结果")
	}

	if(UNZIP) {
		console.log("开始解压", filename)
		try{
			res = pako.ungzip(res)
		}catch(error){
			throw new Error("解压失败 " + filename + ": " + errorMessage(error))
		}
	}
	var newName = getFullFileNameNoSuffix(filename) + ".js"

	try{
		fs.writeFileSync(newName,res)
	}catch(error){
		throw new Error("写入出错 " + newName + ": " + errorMessage(error))
	}
	console.log("写入完毕:",newName)
}

function xxteaEncode(filename){
	var data;
	try{
		data = fs.readFileSync(filename)
	}catch(error){
		throw new Error("读取文件失败 " + filename + ": " + errorMessage(error))
	}

	var res;
	if(UNZIP) {
		console.log("开始压缩", filename)
		try{
			res = pako.gzip(data,{ level:6})//不同等级压缩前后大小都和之前的不一样
		}catch(error){
			throw new Error("压缩失败 " + filename + ": " + errorMessage(error))
		}
	}else{
		res = data
	}

	try{
		res = xxtea.encrypt(res,xxtea.toBytes(KEY))
	}catch(error){
		throw new Error("加密失败 " + filename + ": " + errorMessage(error))
	}
	if(res == null){
		throw new Error("加密失败 " + filename + ": xxtea.encrypt 返回空结果")
	}

	var newName = getFullFileNameNoSuffix(filename) + ".jsc"
	try{
		fs.writeFileSync(newName,res)
	}catch(error){
		throw new Error("写入出错 " + newName + ": " + errorMessage(error))
	}
	console.log("写入完毕:",newName)
}

//文件遍历方法
function fileDisplay(filePath,op,failures){
	var files;
	try{
		files = fs.readdirSync(filePath)
	}catch(error){
		failures.push(new Error("读取目录失败 " + filePath + ": " + errorMessage(error)))
		return
	}

	files.forEach(function(filename){
		var filedir = path.join(filePath, filename);
		var stats;
		try{
			stats = fs.statSync(filedir)
		}catch(error){
			failures.push(new Error("获取文件stats失败 " + filedir + ": " + errorMessage(error)))
			return
		}

		if(stats.isDirectory()){
			fileDisplay(filedir,op,failures)
			return
		}
		if(!stats.isFile()){
			return
		}

		var suffix = path.extname(filedir);
		var shouldDecode = op == "d" && suffix == ".jsc";
		var shouldEncode = op == "e" && suffix == ".js";
		if(!shouldDecode && !shouldEncode){
			return
		}

		try{
			console.log(filedir,shouldDecode ? "解密" : "加密");
			if(shouldDecode){
				xxteaDecode(filedir)
			}else{
				xxteaEncode(filedir)
			}
			try{
				fs.unlinkSync(filedir)
			}catch(error){
				throw new Error("删除原文件失败 " + filedir + ": " + errorMessage(error))
			}
		}catch(error){
			failures.push(error instanceof Error ? error : new Error(errorMessage(error)))
		}
	});
}

function main(){
	var op = process.argv[2]
	if(op != "d" && op != "e"){
		throw new Error("无效操作: 请使用 d 解密或 e 加密")
	}

	var failures = []
	fileDisplay(FILEPATH,op,failures);
	if(failures.length > 0){
		failures.forEach(function(error){
			console.error(error.message)
		})
		throw new Error("处理失败，共有 " + failures.length + " 个错误")
	}
}

try{
	main()
}catch(error){
	console.error(errorMessage(error))
	process.exitCode = 1
}
