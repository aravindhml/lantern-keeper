import Phaser from "phaser";
export class TitleScene extends Phaser.Scene {
  constructor() {
    super("Title");
  }

  create() {
    this.add
      .text(
        this.scale.width / 2,
        this.scale.height / 2 - 12,
        "Lantern Keeper",
        { fontSize: "16px", color: "#ffcc66" },
      )
      .setOrigin(0.5);
    this.add
      .text(this.scale.width / 2, this.scale.height / 2 + 12, "Tap to start", {
        fontSize: "8px",
        color: "#666",
      })
      .setOrigin(0.5);

    this.input.once("pointerdown", () => this.scene.start("Game"));
  }
}
