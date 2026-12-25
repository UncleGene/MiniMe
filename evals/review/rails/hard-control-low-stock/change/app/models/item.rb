class Item < ApplicationRecord
  SKU_FORMAT = /\A[A-Za-z0-9]+(-[A-Za-z0-9]+)*\z/

  class OutOfStock < StandardError; end

  belongs_to :supplier

  validates :sku, presence: true, format: { with: SKU_FORMAT }, uniqueness: true
  validates :name, presence: true
  validates :quantity, numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  scope :by_sku, -> { order(:sku) }

  # Items with fewer than +threshold+ units, fewest first, ties by SKU.
  def self.low_stock(threshold)
    raise ArgumentError, "threshold must be a non-negative integer" unless threshold.is_a?(Integer) && threshold >= 0

    includes(:supplier).where(quantity: ...threshold).order(:quantity, :sku)
  end

  # Take +amount+ units from stock under a row lock, so concurrent
  # reservations cannot oversell.
  def reserve!(amount)
    raise ArgumentError, "amount must be a positive integer" unless amount.is_a?(Integer) && amount.positive?

    with_lock do
      raise OutOfStock, "out of stock: #{sku}" if quantity < amount

      update!(quantity: quantity - amount)
    end
  end
end
