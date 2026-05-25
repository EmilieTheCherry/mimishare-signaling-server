export const generateRoomCode = () => {
  let code = "";
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (let i = 0; i < 5; i++)
    code += characters[Math.floor(Math.random() * characters.length)];
  return code;
};
