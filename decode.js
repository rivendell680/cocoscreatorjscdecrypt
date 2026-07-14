var fs = require("fs");
var path = require("path")
var pako = require("pako")
var xxtea = require("xxtea-node");

var FILEPATH = path.resolve('./../');
var KEY = "xxxxxxxx-xxxx-xx"  //cocoscreator 的 工程加密key
var UNZIP = true                //是否启用压缩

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
            res = pako.inflate(res)
        }catch(error){
            throw new Error("解压失败 " + filename + ": " + errorMessage(error))
        }
    }
    var newName = filename + ".js"

    try{
        fs.writeFileSync(newName,res)
    }catch(error){
        throw new Error("写入出错 " + newName + ": " + errorMessage(error))
    }
    console.log("写入完毕:",newName)
}

//文件遍历方法
function fileDisplay(filePath,failures){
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
            console.log("进入目录:",filedir)
            fileDisplay(filedir,failures)
            return
        }
        if(!stats.isFile() || path.extname(filedir) != ".jsc"){
            return
        }

        console.log(filedir);
        try{
            xxteaDecode(filedir)
        }catch(error){
            failures.push(error instanceof Error ? error : new Error(errorMessage(error)))
        }
    });
}

function main(){
    var failures = []
    fileDisplay(FILEPATH,failures);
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
