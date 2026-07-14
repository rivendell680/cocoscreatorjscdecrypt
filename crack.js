/*
r.......Cocos Ga
me..............
af5a0ac6-6c9d-47
........jsb-adap
ter/jsb-builtin.
js......main.js.
*/

const md5File = require('md5-file')

const { fs, path, pako, stripSuffix, xxteaDecrypt, xxteaEncrypt, walkDir } = require("./lib/common");

var FILEPATH = path.resolve('./../cn.isir.jz2/');
var KEY = "18237418234-f3a3-4b"  //cocoscreator 的 工程加密key
var UNZIP = true              //是否启用压缩

function getFileMD5(filename){
	const hash = md5File.sync(filename)
	console.log(`The MD5 sum of ${filename} is: ${hash}`)
	return hash;
}
function xxteaDecode(filename){
		var data;
		try{
			data =  fs.readFileSync(filename)
		}catch(error){
			console.log("读取文件失败",filename);
            return
		}
        var res = xxteaDecrypt(data, KEY)
        if(res == null){
            console.log("解密失败")
            return
        }

        if(UNZIP) {
            console.log("开始解压", filename)
            res = pako.ungzip(res)
        }
        var newName = stripSuffix(filename) + ".js"

		try{
			fs.writeFileSync(newName,res)
		}
		catch(error){
            console.log(newName,"写入出错")
            return
        }
		console.log("写入完毕:",newName)
    
}

function xxteaEncode(filename){
		var data;
		try{
			data =  fs.readFileSync(filename)
		}catch(error){
			console.log("读取文件失败",filename);
            return
		}
        var res;
        if(UNZIP) {
            console.log("开始压缩", filename)
            res = pako.gzip(data,{ level:6})//不同等级压缩前后大小都和之前的不一样
        }else{
			res = data
		}
        res = xxteaEncrypt(res, KEY)
        if(res == null){
            console.log("加密失败")
            return
        }
        var newName = stripSuffix(filename) + ".jsc"
        try{
			fs.writeFileSync(newName,res)
		}
		catch(error){
            console.log(newName,"写入出错")
            return
        }
		console.log("写入完毕:",newName)
		//getFileMD5(newName){
}

//文件遍历方法
function fileDisplay(filePath,op){
    walkDir(filePath, function(filedir){
        var suffix = path.extname(filedir);
        if (suffix == ".jsc" || suffix == ".js" ){
            if (op=="d" && suffix == ".jsc" ){
                console.log(filedir,"解密");
                xxteaDecode(filedir)
                fs.unlinkSync(filedir)
            }
            else if(op=="e" && suffix == ".js"){
                console.log(filedir,"加密");
                xxteaEncode(filedir)
                fs.unlinkSync(filedir)
            }
            else{
                console.log("invalid",filedir)
            }
        }
    });
}

const [node, path0, ...argv] = process.argv;
var op = argv[0]
fileDisplay(FILEPATH,op);
