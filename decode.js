const { fs, path, pako, xxteaDecrypt, walkDir } = require("./lib/common");

var FILEPATH = path.resolve('./../');
var KEY = "xxxxxxxx-xxxx-xx"  //cocoscreator 的 工程加密key
var UNZIP = true                //是否启用压缩

function xxteaDecode(filename){
    fs.readFile(filename,function(error,data){
        if(error){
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
            res = pako.inflate(res)
        }
        var newName = filename + ".js"

        fs.writeFile(newName,res,function(error){
            if(error!=null){
                console.log(newName,"写入出错")
                return
            }
            console.log("写入完毕:",newName)
        })
    })
}

//文件遍历方法
function fileDisplay(filePath){
    walkDir(filePath, function(filedir){
        if (path.extname(filedir) == ".jsc"){
            console.log(filedir);
            xxteaDecode(filedir)
            // 读取文件内容
            //var content = fs.readFileSync(filedir, 'utf-8');
            //console.log(content);
        }
    });
}



//调用文件遍历方法
fileDisplay(FILEPATH);
