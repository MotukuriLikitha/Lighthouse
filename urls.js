export const flow = [
  {
    name: "Home",
    waitFor: "#carouselExampleIndicators",
    action: async (page) => {
      await page.goto("https://demoblaze.com", {
        waitUntil: "domcontentloaded",
        timeout: 60000
      });
    }
  },
  {
    name: "Login",
    waitFor: "#nameofuser",
    action: async (page) => {
      await page.click("#login2");
      await page.waitForSelector("#logInModal", { state: "visible" });

      await page.fill("#loginusername", "test");
      await page.fill("#loginpassword", "test");
      await page.click('button[onclick="logIn()"]');
    }
  },
  {
    name: "Laptops",
    waitFor: ".card-title",
    action: async (page) => {
      await page.click(`a[onclick="byCat('notebook')"]`);
    }
  },
  {
    name: "Product",
    waitFor: ".name",
    action: async (page) => {
      await page.click(".card-title a");
    }
  },
  {
    name: "Cart",
    waitFor: "#tbodyid",
    action: async (page) => {
      await page.click("#cartur");
    }
  }
];