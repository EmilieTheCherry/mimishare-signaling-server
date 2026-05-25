import { Server, Socket } from "socket.io";
import {
  MESSAGE_TYPE,
  type ClientToServerEvents,
  type IceCandidateEvent,
  type JoinRoomEvent,
  type SdpAnswerEvent,
  type SdpOfferEvent,
  type ServerToClientEvents,
} from "./WebSocketEvent.js";
import { generateRoomCode } from "./util/roomCodeGenerator.js";

const io = new Server<ClientToServerEvents, ServerToClientEvents>(3000, {
  cors: {
    origin: "*",
  },
});

const getClientsInRoom = (roomId: string) => [
  ...(io.sockets.adapter.rooms.get(roomId) ?? []),
];

const printClientsInRoom = (roomId: string) => {
  const clients = getClientsInRoom(roomId);
  console.log(`Current clients in room "${roomId}" : [${clients.join(", ")}]`);
};

io.on(
  "connection",
  (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
    console.log(`New websocket connection established, id : ${socket.id}`);

    socket.on(MESSAGE_TYPE.JOIN_ROOM, ({ roomId, role }: JoinRoomEvent) => {
      roomId = roomId ?? generateRoomCode();
      console.log(`[${socket.id}] join-room ${roomId}`);
      socket.join(roomId);
      socket.to(roomId).emit(MESSAGE_TYPE.USER_JOINED_ROOM, {
        from: socket.id,
        role: role,
      });
      io.to(socket.id).emit(MESSAGE_TYPE.ROOM_CREATED, {
        from: socket.id,
        roomCode: roomId,
      });

      socket.on("disconnect", () => {
        console.log(`[${socket.id}] disconnect ${roomId}`);
        socket.leave(roomId);
        socket
          .to(roomId)
          .emit(MESSAGE_TYPE.USER_LEFT_ROOM, { from: socket.id });
        printClientsInRoom(roomId);
      });
      printClientsInRoom(roomId);
    });

    socket.on(MESSAGE_TYPE.OFFER, (sdpOffer: Omit<SdpOfferEvent, "from">) => {
      socket.to(sdpOffer.to).emit(MESSAGE_TYPE.OFFER, {
        from: socket.id,
        to: sdpOffer.to,
        offer: sdpOffer.offer,
      });
    });

    socket.on(
      MESSAGE_TYPE.ANSWER,
      (sdpAnswer: Omit<SdpAnswerEvent, "from">) => {
        socket.to(sdpAnswer.to).emit(MESSAGE_TYPE.ANSWER, {
          from: socket.id,
          to: sdpAnswer.to,
          answer: sdpAnswer.answer,
        });
      },
    );

    socket.on(MESSAGE_TYPE.ICE_CANDIDATE, (iceCandidate: IceCandidateEvent) => {
      socket.to(iceCandidate.to).emit(MESSAGE_TYPE.ICE_CANDIDATE, {
        to: iceCandidate.to,
        ice: iceCandidate.ice,
      });
    });
  },
);
