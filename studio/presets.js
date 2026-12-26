const docs=[
 {
  "title": "空载分压公式",
  "type": "custom",
  "assumptions": [
   {
    "id": "D",
    "label": "输出测量端已断开",
    "on": false
   },
   {
    "id": "Z",
    "label": "测量端输入阻抗无限大",
    "on": true
   },
   {
    "id": "P",
    "label": "两电阻均为有限正值",
    "on": true
   }
  ],
  "steps": [
   {
    "id": "I",
    "formula": "Iₗ = 0",
    "note": "端口断开或接理想电压表，测量支路都不取电流。",
    "requires": [
     [
      "D"
     ],
     [
      "Z"
     ]
    ]
   },
   {
    "id": "K",
    "formula": "I₁ = I₂ + Iₗ",
    "note": "节点电流守恒。",
    "requires": [
     []
    ]
   },
   {
    "id": "S",
    "formula": "I₁ = I₂",
    "note": "代入零负载电流。",
    "requires": [
     [
      "I",
      "K"
     ]
    ]
   },
   {
    "id": "V",
    "formula": "Vₒ = Vᵢ R₂ / (R₁ + R₂)",
    "note": "串联电流相等且分母非零。",
    "requires": [
     [
      "P",
      "S"
     ]
    ]
   }
  ]
 },
 {
  "title": "反相放大器",
  "type": "inverting",
  "input": {
   "vin": 0.1,
   "ri": 1000,
   "rf": 9000,
   "gain": 100,
   "bias": 10,
   "rail": 0.5,
   "noBias": true,
   "infinite": false,
   "clamp": false
  },
  "assumptions": [
   {
    "id": "A",
    "label": "开环增益趋于无穷",
    "on": false
   },
   {
    "id": "B",
    "label": "输入偏置电流为零",
    "on": true
   },
   {
    "id": "L",
    "label": "输出未受限幅",
    "on": true
   }
  ],
  "steps": [
   {
    "id": "S1",
    "formula": "Iᵢ = (Vᵢ − V₋) / Rᵢ",
    "note": "输入支路欧姆定律，正方向指向求和节点。",
    "requires": [
     []
    ]
   },
   {
    "id": "S2",
    "formula": "I𝒇 = (V₋ − Vₒ) / R𝒇",
    "note": "反馈支路从求和节点指向输出。",
    "requires": [
     []
    ]
   },
   {
    "id": "S3",
    "formula": "Iᵢ = I𝒇 + Iᵦ",
    "note": "取偏置电流流入反相端为正。即使输出削顶，节点仍满足电流守恒。",
    "requires": [
     [
      "S1",
      "S2"
     ]
    ]
   },
   {
    "id": "S4",
    "formula": "Iᵢ = I𝒇",
    "note": "要直接消去偏置项，需要输入端不取电流。",
    "requires": [
     [
      "S3",
      "B"
     ]
    ]
   },
   {
    "id": "S5",
    "formula": "V₋ ≈ V₊ = 0",
    "note": "虚地近似需要负反馈线性工作，且开环增益足够大。此处按无限增益极限判断。",
    "requires": [
     [
      "A",
      "L"
     ]
    ]
   },
   {
    "id": "S6",
    "formula": "Vₒ ≈ −(R𝒇 / Rᵢ) Vᵢ",
    "note": "用虚地代入两支路电流并整理。某个输入下恰好相同，仍不能补足推导依据。",
    "requires": [
     [
      "S4",
      "S5"
     ]
    ]
   }
  ]
 }
];
