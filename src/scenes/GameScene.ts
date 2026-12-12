import Phaser from "phaser";

export class GameScene extends Phaser.Scene {
  constructor() {
    super("Game");
  }

  create() {
    this.add.text(4, 4, "Lantern Keeper", { fontSize: "8px", color: "#666" });
  }
}
