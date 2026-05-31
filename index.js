import http from "http"
import { Server } from "socket.io"
import dotenv from "dotenv"
import { v4 as uuid } from "uuid"
dotenv.config()
const server=http.createServer()
const port=process.env.PORT || 5000

const io=new Server(server,{cors:{origin:"*"}})
const waitingqueue=[]
const activePairs=new Map()    //  [user a,user b]
// [user b,user a]

io.on("connection",(socket)=>{
    console.log(socket.id);

    if(waitingqueue.includes(socket.id)) return
    socket.on("start",()=>{
        if(waitingqueue.length>0){
            const partner=waitingqueue.shift()
            const roomId=uuid()
            activePairs.set(socket.id,partner)
            activePairs.set(partner,socket.id)
            socket.emit("matched",{roomId})
            socket.to(partner).emit("matched",{roomId})

        }
        else{
            waitingqueue.push(socket.id)
            socket.emit("waiting")
        }
    })
    socket.on("next",()=>{
        handleLeave(socket.id)
    })

    socket.on("disconnect",()=>{
        handleLeave(socket.id)
    })
    
    function handleLeave(id){
        const index=waitingqueue.indexOf(id)
        if(index!==-1){
            waitingqueue.splice(index,1)
        }
        const partner=activePairs.get(id)
        if(partner){
            io.to(partner).emit("partner_left")
            activePairs.delete(id)
            activePairs.delete(partner)
        }
    }
})

server.listen(port,()=>{
    console.log("server is started at",port)
})