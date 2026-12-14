import Phaser from "phaser";

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOver");
  }
  create(data: { score: number }) {
    this.add
      .text(
        this.scale.width / 2,
        this.scale.height / 2,
        `Out of light!\nScore: ${data.score}\nTap to retry`,
        {
          fontSize: "24px",
          color: "#ffcc66",
          align: "center",
        },
      )
      .setOrigin(0.5)
      .setDepth(10);
    this.time.delayedCall(500, () => {
      this.input.once("pointerdown", () => this.scene.start("Game"));
    });
  }
}
